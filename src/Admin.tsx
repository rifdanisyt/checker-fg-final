import {useEffect,useRef,useState} from 'react';import {MixInput,KetPilih,ProdukPilih} from './Pilih';import {useLiveQuery} from 'dexie-react-hooks';
import {db,Pallet,Sesi,Chlog} from './db';import {server,masukChecker,masukAdmin,masukLangsungAdmin,adaAdmin,adminTulis,sinkron,adalahAdmin,emailSaya} from './sync';import {useOpsi,uni} from './opsi';import {AKUN} from './akun';

export async function catat(pid:string,who:string,alasan:string,lama:any,baru:any,admin=false){
  const c:Chlog={id:crypto.randomUUID(),pid,who,waktu:Date.now(),alasan,lama,baru};
  if(admin)await adminTulis('chlog',c.id,c);else await db.chlog.add(c);
}
const saya=()=>{try{return JSON.parse(localStorage.getItem('saya')||'{}').nama||'Checker'}catch{return 'Checker'}};
export const keRelease=async(p:Pallet)=>{await db.pallets.update(p.id,{status:'Release',waktuUbah:Date.now()});await catat(p.id,saya(),'',{status:p.status},{status:'Release'})};
export const hapus=async(p:Pallet)=>{await db.pallets.delete(p.id);await catat(p.id,saya(),'Hapus',{no:p.no,produk:p.produk,berat:p.berat},{})};

export const Badge=({s}:{s:string})=><span className={'st st-'+s}>{s}</span>;
export function Status3({v,on}:{v:string;on:(x:string)=>void}){
  return <div className="g3">{['Release','Hold','Reject'].map(x=><button key={x} type="button" className={'sb sb-'+x+(v===x?' on':'')} onClick={()=>on(x)}>{x}</button>)}</div>;
}
/** Layar masuk: pilih Checker (nama + kode) atau Admin (kode admin). */
export function Login({onOk}:{onOk:()=>void}){
  const [peran,setPeran]=useState<'checker'|'admin'>(localStorage.getItem('peran')==='admin'?'admin':'checker');
  const [a,setA]=useState(localStorage.getItem('akun')||AKUN[0].email);
  const [k,setK]=useState('');const [e,setE]=useState('');
  const masuk=async()=>{
    const m=peran==='admin'?await masukLangsungAdmin(k):await masukChecker(a,k);if(m)return setE(m);
    let s:any={shift:'1',grup:'A',nama:''};try{s={...s,...JSON.parse(localStorage.getItem('saya')||'{}')}}catch{}
    const nama=peran==='admin'?'Admin':(AKUN.find(x=>x.email===a)?.nama||s.nama);
    localStorage.setItem('peran',peran);if(peran==='checker')localStorage.setItem('akun',a);
    localStorage.setItem('saya',JSON.stringify({...s,nama}));onOk()};
  return <main className="login"><div className="k"><b>Masuk sebagai</b>
   <div className="g" style={{margin:'8px 0'}}>{(['checker','admin'] as const).map(x=>
     <button key={x} className={peran===x?'p':''} onClick={()=>{setPeran(x);setE('')}}>{x==='admin'?'Admin':'Checker'}</button>)}</div>
   {peran==='checker'&&<><label>Akun checker</label>
    <select value={a} onChange={x=>setA(x.target.value)}>{AKUN.map(x=><option key={x.email} value={x.email}>{x.nama}</option>)}</select></>}
   <label>{peran==='admin'?'Kode admin':'Kode akses'}</label>
   <input type="password" value={k} onChange={x=>setK(x.target.value)} style={{marginBottom:10}}/>
   {e&&<div className="w">{e}</div>}<button className="p" onClick={masuk}>Masuk</button></div></main>;
}

export function Status(){
  const [,tik]=useState(0);const [msg,setMsg]=useState('');useEffect(()=>{const i=setInterval(()=>tik(x=>x+1),5000);return()=>clearInterval(i)},[]);
  const n=useLiveQuery(()=>db.outbox.count(),[],0);
  const b=useLiveQuery(async()=>{const m=new Map<string,number>();(await db.pallets.toArray()).forEach(p=>{const k=p.jenis+p.tanggal+p.no;m.set(k,(m.get(k)||0)+1)});
    return [...m.values()].filter(v=>v>1).length},[],0);
  const t=+(localStorage.getItem('lastSync')||0),er=localStorage.getItem('syncErr');
  return <p style={{fontSize:13}}>{server?`Sinkronisasi: ${navigator.onLine?'online':'offline'} · ${n} belum terkirim · terakhir ${t?new Date(t).toLocaleTimeString('id'):'belum pernah'}`:'Mode lokal (server belum diatur)'}
   {er&&<><br/>Gagal sinkron: {er}</>}{b>0&&<b style={{color:'#b00'}}><br/>{b} nomor pallet bentrok (dobel dari dua HP). Selesaikan di Rekap.</b>}
   {server&&<><br/><button className="s" onClick={async()=>{setMsg('Menyinkronkan...');setMsg(await sinkron());tik(x=>x+1)}}>Sinkron sekarang</button> <b>{msg}</b></>}</p>;
}

/** Form ubah pallet (semua isian). admin=true: wajib alasan, ditandai "Koreksi admin", ditulis lewat akun admin. */
export function Ubah({p,admin,onDone,inline}:{p:Pallet;admin:boolean;onDone:()=>void;inline?:boolean}){
  const ref=useRef<HTMLDivElement>(null);useEffect(()=>{ref.current?.scrollIntoView({block:'nearest',behavior:'smooth'})},[]);
  const o=useOpsi(p.jenis);
  const [f,setF]=useState({tanggal:p.tanggal,line:p.line,mix:p.mix,no:String(p.no).padStart(3,'0'),shift:String(p.shift),grup:p.grup,
    produk:p.produk,material:p.material||'',kemasan:p.kemasan,berat:String(p.berat),status:p.status as string,ket:p.ket,alasan:''});
  const [err,setErr]=useState('');
  const s=(k:string)=>(e:any)=>setF({...f,[k]:k==='mix'?e.target.value.toUpperCase():e.target.value});
  const Pl=(k:'line'|'produk'|'kemasan',judul:string)=><><label>{judul}</label>
    <select value={f[k]} onChange={k==='produk'?(e:any)=>setF({...f,produk:e.target.value,material:o.material?.[e.target.value]??f.material}):s(k)}>{uni(o[k],f[k]).map(x=><option key={x}>{x}</option>)}</select></>;
  const simpan=async()=>{
    const no=parseInt(f.no)||0,berat=parseFloat(f.berat);
    if(no<1||!(berat>0)||!f.tanggal||!f.mix.trim())return setErr('Tanggal, mix, nomor, dan berat harus diisi dengan benar.');
    if(admin&&!f.alasan.trim())return setErr('Alasan wajib diisi.');
    if(await db.pallets.where({jenis:p.jenis,tanggal:f.tanggal}).filter(x=>x.no===no&&x.id!==p.id).count())return setErr('Nomor itu sudah dipakai pallet lain pada tanggal produksi ini.');
    const baru:Pallet={...p,tanggal:f.tanggal,line:f.line,mix:f.mix.trim(),no,shift:+f.shift,grup:f.grup,produk:f.produk,material:f.material.trim(),kemasan:f.kemasan,berat,
      status:f.status as Pallet['status'],ket:f.ket,waktuUbah:Date.now()};
    const lama:any={},nb:any={};
    (['tanggal','line','mix','no','shift','grup','produk','material','kemasan','berat','status','ket'] as const).forEach(k=>{if(p[k]!==baru[k]){lama[k]=p[k];nb[k]=baru[k]}});
    if(!Object.keys(nb).length)return onDone();
    if(admin){baru.koreksi='Ya, '+new Date().toLocaleString('id',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'});await adminTulis('pallets',p.id,baru)}
    else await db.pallets.put(baru);
    await catat(p.id,admin?'Admin':saya(),f.alasan,lama,nb,admin);onDone();
  };
  return <div ref={ref} className={inline?'ubah-in':'k wide ubah'}><b>Ubah pallet {String(p.no).padStart(3,'0')} ({p.jenis})</b>
   <label>Tanggal produksi</label><input type="date" value={f.tanggal} onChange={s('tanggal')}/>
   <div className="g"><div>{Pl('line','Line')}</div><div><label>Mix</label><MixInput jenis={p.jenis} v={f.mix} on={v=>setF({...f,mix:v})}/></div>
   <div><label>No. pallet</label><input inputMode="numeric" value={f.no} onChange={s('no')}/></div>
   <div><label>Berat (kg)</label><input inputMode="decimal" value={f.berat} onChange={s('berat')}/></div>
   <div><label>Shift (label)</label><select value={f.shift} onChange={s('shift')}>{['1','2','3'].map(x=><option key={x}>{x}</option>)}</select></div>
   <div><label>Grup (label)</label><select value={f.grup} onChange={s('grup')}>{['A','B','C','D'].map(x=><option key={x}>{x}</option>)}</select></div></div>
   <label>Nama produk</label><ProdukPilih jenis={p.jenis} v={f.produk} list={uni(o.produk,f.produk)} material={o.material||{}} on={x=>setF({...f,produk:x,material:o.material?.[x]??f.material})}/><label>No. Material</label><input value={f.material} onChange={s('material')}/>{Pl('kemasan','Kemasan')}
   <label>Status</label><Status3 v={f.status} on={v=>setF({...f,status:v})}/>
   <label>Keterangan</label><KetPilih v={f.ket} opsi={o.ket||[]} on={v=>setF({...f,ket:v})}/>
   {admin&&<><label>Alasan (wajib)</label><input value={f.alasan} onChange={s('alasan')}/></>}
   {err&&<div className="w" style={{marginTop:8}}>{err}</div>}
   <button className="p" style={{marginTop:8}} onClick={simpan}>Simpan perubahan</button><button style={{marginTop:8}} onClick={onDone}>Batal</button></div>;
}

export function Admin(){
  const [ok,setOk]=useState(adaAdmin());const [kode,setKode]=useState('');const [err,setErr]=useState('');
  const sesi=useLiveQuery(()=>db.sesi.toArray(),[],[] as Sesi[]);
  const [pilih,setPilih]=useState<Sesi|null>(null);const [edit,setEdit]=useState<Pallet|null>(null);
  const ps=useLiveQuery(async()=>pilih?await db.pallets.where('sesiId').equals(pilih.sid).and(p=>p.jenis===pilih.jenis).sortBy('no'):[] as Pallet[],[pilih?.id],[] as Pallet[]);
  const log=useLiveQuery(()=>db.chlog.orderBy('waktu').reverse().limit(30).toArray(),[],[] as Chlog[]);
  if(!server)return <div className="k">Mode Admin butuh server. Isi dulu <code>src/config.ts</code> (lihat README).</div>;
  if(!ok)return <div className="k"><b>Kode admin</b><input type="password" value={kode} onChange={e=>setKode(e.target.value)} style={{margin:'10px 0'}}/>
    {err&&<div className="w">{err}</div>}<button className="p" onClick={async()=>{const m=await masukAdmin(kode);m?setErr(m):setOk(true)}}>Masuk sebagai admin</button></div>;
  const buka=async(s:Sesi)=>{const a=prompt('Alasan membuka kembali shift (wajib)');if(!a?.trim())return;
    await catat(s.sid,'Admin',a,{status:'ditutup',operator:s.operator},{status:'dibuka kembali oleh admin'},true);await adminTulis('sesi',s.id,{_del:true});setPilih(null)};
  return <><div className="k"><b>Mode Admin</b> · pilih sesi yang sudah ditutup</div>
   {sesi.map(s=><button key={s.id} style={{marginBottom:8}} onClick={()=>setPilih(s)}>{s.sid.slice(0,10)} · {s.jenis} · Shift {s.sid.slice(11)} ({s.jumlah})</button>)}
   {pilih&&<div className="k"><b>{pilih.jenis} {pilih.sid}</b><button style={{margin:'8px 0'}} onClick={()=>buka(pilih)}>Buka kembali shift</button>
    {ps.map(p=><div key={p.id} style={{marginTop:6}}>{String(p.no).padStart(3,'0')} · {p.produk} · <Badge s={p.status}/>{p.koreksi?' · Koreksi admin':''}
      <button className="s" style={{marginLeft:8}} onClick={()=>setEdit(p)}>Ubah</button></div>)}</div>}
   {edit&&<Ubah key={edit.id} p={edit} admin onDone={()=>setEdit(null)}/>}
   <div className="k"><b>Catatan perubahan</b>{log.map(c=><div key={c.id} style={{fontSize:12,marginTop:6}}>{new Date(c.waktu).toLocaleString('id')} · {c.who} · {c.alasan||'-'}<br/>{JSON.stringify(c.lama)} → {JSON.stringify(c.baru)}</div>)}</div></>;
}

/** Alasan sebuah pallet tidak boleh diubah akun ini ('' = boleh). Admin selalu boleh. */
export function alasanKunci(p:Pallet,tertutup:Set<string>,hariIni:string):string{
  if(adalahAdmin())return '';
  if(tertutup.has(p.sesiId+'-'+p.jenis))return 'shift sudah di-closing';
  if((p.sesiId?p.sesiId.slice(0,10):p.tanggal)!==hariIni)return 'hari kerja sudah lewat';
  if(server){const milik=p.akun?p.akun===emailSaya():p.checker===saya();if(!milik)return 'data milik '+(p.checker||'akun lain')}
  return '';
}
export const Menu=({h,t,d,p}:{h:string;t:string;d:string;p?:boolean})=>
  <a className={'b'+(p?' p':'')} href={h}><b>{t}</b><span className="d">{d}</span></a>;
/** Beranda khusus admin: tanpa isian, hanya pemeriksaan dan koreksi. */
export function BerandaAdmin(){
  return <><div className="home"><div className="side"><div className="k"><b>Beranda Admin</b>
   <div className="hint">Admin tidak mengisi data pallet. Tugas admin: memeriksa, mengoreksi bila perlu, dan mengunduh laporan.</div></div></div>
   <div className="menus">
    <h3 className="grp">Pemeriksaan dan koreksi</h3>
    <div className="mg">
     <Menu p h="#/admin" t="Koreksi data" d="Ubah pallet di shift yang sudah ditutup, atau buka kembali shift"/>
     <Menu h="#/rekap" t="Rekap semua hari" d="Lihat data per hari, ubah bila perlu, unduh Excel"/></div>
    <h3 className="grp">Laporan dan lainnya</h3>
    <div className="mg">
     <Menu h="#/riwayat" t="Riwayat dan Excel" d="Unduh laporan harian atau per shift"/>
     <Menu h="#/dicari" t="Pallet Dicari" d="Pantau nomor pallet yang belum ketemu"/>
     <Menu h="#/pengaturan" t="Pengaturan" d="Daftar produk dan nomor material, ganti kode, cadangan"/></div>
   </div></div>
   <Status/></>;
}
