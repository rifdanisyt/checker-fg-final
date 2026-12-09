import {createClient,SupabaseClient} from '@supabase/supabase-js';
import {db} from './db';import {URL_SUPABASE,KUNCI_PUBLIK,EMAIL_ADMIN} from './config';
export const server=!!(URL_SUPABASE&&KUNCI_PUBLIK);
export const sb:SupabaseClient|null=server?createClient(URL_SUPABASE,KUNCI_PUBLIK):null;
let adminSb:SupabaseClient|null=null;
export const adaAdmin=()=>!!adminSb;
/** Admin masuk langsung dari layar masuk (sesi utama = akun admin). */
export async function masukLangsungAdmin(kode:string){if(!sb)return 'Server belum diatur.';const e=await masuk(sb,EMAIL_ADMIN,kode);if(!e){adminSb=sb;localStorage.setItem('email',EMAIL_ADMIN)}return e}
/** Saat aplikasi dibuka: apakah sudah masuk, dan apakah sesinya milik admin. */
export async function pulihkanPeran(){if(!sb)return false;const {data}=await sb.auth.getSession();if(data.session?.user.email)localStorage.setItem('email',data.session.user.email);if(data.session?.user.email===EMAIL_ADMIN)adminSb=sb;return !!data.session}
export const adalahAdmin=()=>!!sb&&adminSb===sb;
const T:Record<string,[any,string]>={pallets:[db.pallets,'pallets'],sesi:[db.sesi,'shift_sessions'],dicari:[db.dicari,'missing_pallets'],chlog:[db.chlog,'change_log'],opsi:[db.opsi,'master_options']};
const remote=new Set<string>(); // perubahan yang datang dari server tidak dikirim balik
/** Setiap tulis/ubah/hapus lokal otomatis masuk antrean (outbox). */
function pasangHook(){for(const k in T){const t=T[k][0];
  const q=(id:string,op:string)=>{if(remote.delete(k+':'+id))return;queueMicrotask(()=>{db.outbox.put({k:k+':'+id,tbl:k,id,op,ts:Date.now()})})};
  t.hook('creating',(id:any)=>{q(id,'up')});t.hook('updating',(_m:any,id:any)=>{q(id,'up')});t.hook('deleting',(id:any)=>{q(id,'del')})}}
/** Masuk dengan kode; batasi 5 kali salah lalu tunggu 1 menit. Mengembalikan pesan salah, atau '' jika berhasil. */
export async function masuk(c:SupabaseClient,email:string,kode:string){
  if(Date.now()<+(localStorage.getItem('lock')||0))return 'Terlalu banyak percobaan. Tunggu 1 menit.';
  const {error}=await c.auth.signInWithPassword({email,password:kode});
  if(!error){localStorage.setItem('gagal','0');return ''}
  const n=+(localStorage.getItem('gagal')||0)+1;localStorage.setItem('gagal',String(n>=5?0:n));
  if(n>=5)localStorage.setItem('lock',String(Date.now()+60000));
  return 'Kode salah atau tidak ada sinyal.';
}
export const masukChecker=async(email:string,kode:string)=>{const e=await masuk(sb!,email,kode);if(!e)localStorage.setItem('email',email);return e};
export const emailSaya=()=>localStorage.getItem('email')||'';
/** Ganti kode akses akun yang sedang masuk (kode lama diperiksa dulu). Mengembalikan pesan salah, atau '' jika berhasil. */
export async function gantiKode(lama:string,baru:string){
  if(!sb)return 'Server belum diatur.';const email=emailSaya();if(!email)return 'Masuk dulu.';
  const a=await sb.auth.signInWithPassword({email,password:lama});if(a.error)return 'Kode lama salah.';
  const b=await sb.auth.updateUser({password:baru});return b.error?'Gagal: '+b.error.message:'';
}
export async function masukAdmin(kode:string){
  const c=createClient(URL_SUPABASE,KUNCI_PUBLIK,{auth:{persistSession:false,autoRefreshToken:true}});
  const e=await masuk(c,EMAIL_ADMIN,kode);if(!e)adminSb=c;return e;
}
/** Tulis lewat akun admin (server dulu, lalu lokal tanpa masuk antrean). data {_del:true} = hapus. */
export async function adminTulis(tbl:string,id:string,data:any){
  const [t,tn]=T[tbl];
  const {error}=await adminSb!.from(tn).upsert({id,data,updated_at:0});if(error)throw error;
  remote.add(tbl+':'+id);if(data._del)await t.delete(id);else await t.put(data);remote.clear();
}
let jalan=false;
/** Kirim antrean lalu tarik data baru. Mengembalikan pesan hasil yang bisa ditampilkan. */
export async function sinkron():Promise<string>{
  if(!sb)return 'Server belum diatur.';
  if(!navigator.onLine)return 'Tidak ada sinyal.';
  if(jalan)return 'Sinkronisasi sedang berjalan, coba lagi sebentar.';
  if(!(await sb.auth.getSession()).data.session)return 'Belum masuk. Tutup aplikasi, buka lagi, lalu masukkan PIN.';
  jalan=true;let kirim=0,terima=0,tolak=0;
  try{
    for(const o of await db.outbox.orderBy('k').toArray()){ // kirim antrean
      const [t,tn]=T[o.tbl];const row=o.op==='up'?await t.get(o.id):null;
      const {error}=await sb.from(tn).upsert({id:o.id,data:row||{_del:true,akun:emailSaya()},updated_at:0});
      if(error){
        // hanya penolakan aturan keamanan (mis. sesi terkunci) yang dibuang; "permission denied for table" tetap dianggap gagal
        if(error.code==='42501'&&/row-level security/i.test(error.message))tolak++;else throw error;
      }else kirim++;
      await db.outbox.delete(o.k);
    }
    for(const k in T){ // tarik perubahan baru
      const [t,tn]=T[k];let max=+(localStorage.getItem('pull-'+k)||0);
      const {data,error}=await sb.from(tn).select('id,data,updated_at').gt('updated_at',max).order('updated_at').limit(1000);
      if(error)throw error;
      for(const r of data||[]){remote.add(k+':'+r.id);if(r.data._del)await t.delete(r.id);else await t.put(r.data);max=Math.max(max,r.updated_at);terima++}
      remote.clear();localStorage.setItem('pull-'+k,String(max));
    }
    localStorage.setItem('lastSync',String(Date.now()));localStorage.removeItem('syncErr');
    return `Selesai. Terkirim ${kirim}, diterima ${terima}${tolak?`, ditolak aturan ${tolak}`:''}.`;
  }catch(e:any){const m=(e.code?e.code+': ':'')+(e.message||'gagal');localStorage.setItem('syncErr',m);return 'Gagal: '+m}
  finally{jalan=false}
}
/** Masukkan semua data di HP ini ke antrean kirim (untuk data yang dulu belum sempat terkirim). */
export async function kirimUlangSemua(){
  for(const k in T){const ids=await T[k][0].toCollection().primaryKeys();
    await db.outbox.bulkPut(ids.map((id:string)=>({k:k+':'+id,tbl:k,id,op:'up',ts:Date.now()})))}
}
export function mulaiSinkron(){pasangHook();sinkron();setInterval(sinkron,30000);addEventListener('online',sinkron)}
