import {createClient,SupabaseClient} from '@supabase/supabase-js';
import {db} from './db';import {URL_SUPABASE,KUNCI_PUBLIK,EMAIL_CHECKER,EMAIL_ADMIN} from './config';
export const server=!!(URL_SUPABASE&&KUNCI_PUBLIK);
export const sb:SupabaseClient|null=server?createClient(URL_SUPABASE,KUNCI_PUBLIK):null;
let adminSb:SupabaseClient|null=null;
export const adaAdmin=()=>!!adminSb;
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
export const masukChecker=(kode:string)=>masuk(sb!,EMAIL_CHECKER,kode);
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
export async function sinkron(){
  if(!sb||jalan||!navigator.onLine)return;
  if(!(await sb.auth.getSession()).data.session)return;
  jalan=true;
  try{
    for(const o of await db.outbox.orderBy('k').toArray()){ // kirim antrean
      const [t,tn]=T[o.tbl];const row=o.op==='up'?await t.get(o.id):null;
      const {error}=await sb.from(tn).upsert({id:o.id,data:row||{_del:true},updated_at:0});
      if(error&&error.code!=='42501')throw error; // 42501 = ditolak aturan (mis. sesi terkunci): dibuang dari antrean
      await db.outbox.delete(o.k);
    }
    for(const k in T){ // tarik perubahan baru
      const [t,tn]=T[k];let max=+(localStorage.getItem('pull-'+k)||0);
      const {data,error}=await sb.from(tn).select('id,data,updated_at').gt('updated_at',max).order('updated_at').limit(1000);
      if(error)throw error;
      for(const r of data||[]){remote.add(k+':'+r.id);if(r.data._del)await t.delete(r.id);else await t.put(r.data);max=Math.max(max,r.updated_at)}
      remote.clear();localStorage.setItem('pull-'+k,String(max));
    }
    localStorage.setItem('lastSync',String(Date.now()));localStorage.removeItem('syncErr');
  }catch(e:any){localStorage.setItem('syncErr',e.message||'gagal')}finally{jalan=false}
}
export function mulaiSinkron(){pasangHook();sinkron();setInterval(sinkron,30000);addEventListener('online',sinkron)}
