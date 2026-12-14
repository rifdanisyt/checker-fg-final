import {useEffect,useState} from 'react';import {useLiveQuery} from 'dexie-react-hooks';
import {db,Pallet} from './db';import {Jenis,susunKode,nomorBerikutnya,nomorLoncat,nomorTerdekat,hariKerja,pad} from './lib/codes';import {Closing,Dicari} from './Closing';import {Riwayat,Pengaturan} from './Lain';import {useOpsi,uni} from './opsi';import {Admin,Login,Ubah,Status,keRelease,hapus,Badge,Status3,Menu,BerandaAdmin,alasanKunci} from './Admin';import {server,sb,sinkron,pulihkanPeran,adalahAdmin,emailSaya} from './sync';import {unduhExcel} from './excel';import {MixInput,KetPilih,ProdukPilih,catatTerakhir} from './Pilih';import {useRegisterSW} from 'virtual:pwa-register/react';
const P={Creamer:{line:['01','02'],kemasan:['Big Bag','Zak'],berat:[750,800],produk:['TRC 033','TRC 035','TRC 093','Instan Tea','TRS 07'],mix:'01A'},
Kopi:{line:['1E1','1E2'],kemasan:['Bag','Karton'],berat:[200,170],produk:['T630FL','T44 BC','Kopi Supremo'],mix:'01'}};
const PLANT='TGR2';
function ls<T>(k:string,d:T):T{try{const v=localStorage.getItem(k);return v?JSON.parse(v):d}catch{return d}}
const simpan=(k:string,v:unknown)=>localStorage.setItem(k,JSON.stringify(v));
const hariIni=()=>new Date().toLocaleDateString('sv');
const deviceId=()=>{let d=ls('device','');if(!d){d=crypto.randomUUID();simpan('device',d)}return d};
const Sel=({v,o,on}:{v:string|number;o:(string|number)[];on:(x:string)=>void})=>
 <select value={v} onChange={e=>on(e.target.value)}>{o.map(x=><option key={x}>{x}</option>)}</select>;

function Home(){
  const [s,setS]=useState(ls('saya',{shift:'1',grup:'A',nama:''}));
  useEffect(()=>simpan('saya',s),[s]);
  const t=hariKerja(new Date(),s.shift);
  const dc=useLiveQuery(()=>db.dicari.where('status').equals('Dicari').count(),[],0);
  const n=(j:Jenis)=>useLiveQuery(()=>db.pallets.where('jenis').equals(j).filter(p=>(p.sesiId?p.sesiId.slice(0,10):p.tanggal)===t).count(),[t],0);
  return <>
   <div className="home">
   <div className="side">
    <div className="k"><b>Halo, {s.nama||'Checker'}</b>
     <div className="hint">Hari kerja {t.split('-').reverse().join('/')} · Shift {s.shift}{s.grup}</div>
     <div className="g" style={{marginTop:8}}><div><label>Shift saya</label><Sel v={s.shift} o={['1','2','3']} on={x=>setS({...s,shift:x})}/></div>
     <div><label>Grup</label><Sel v={s.grup} o={['A','B','C','D']} on={x=>setS({...s,grup:x})}/></div></div>
     {(!server||!s.nama)&&<><label>Nama checker</label><input value={s.nama} onChange={e=>setS({...s,nama:e.target.value})}/></>}
     <div className="hint">Pilih shift dan grup Anda sebelum mulai mengisi data.</div></div>
    <div className="k"><b>Urutan kerja</b><div className="hint">1. Isi data pallet, 2. Cek di Rekap, 3. Closing shift. Setelah Closing, data shift Anda terkunci dan tidak bisa diubah lagi.</div></div>
   </div>
   <div className="menus">
    <h3 className="grp">Isi data</h3>
    <div className="mg">
     <Menu p h="#/Creamer" t="Isi data Creamer" d={`Catat pallet baru · ${n('Creamer')} tercatat hari kerja ini`}/>
     <Menu p h="#/Kopi" t="Isi data Kopi" d={`Catat pallet baru · ${n('Kopi')} tercatat hari kerja ini`}/></div>
    <h3 className="grp">Cek dan tutup shift</h3>
    <div className="mg">
     <Menu h="#/rekap" t="Rekap dan ubah data" d="Cek data shift ini, perbaiki bila salah, unduh Excel"/>
     <Menu h="#/closing" t="Closing shift" d="Tutup shift dan serah terima ke produksi"/></div>
    <h3 className="grp">Lainnya</h3>
    <div className="mg">
     <Menu h="#/dicari" t={`Pallet Dicari (${dc})`} d="Nomor pallet yang loncat atau belum ketemu"/>
     <Menu h="#/riwayat" t="Riwayat dan Excel" d="Lihat hari sebelumnya dan unduh laporan"/>
     <Menu h="#/pengaturan" t="Pengaturan" d="Pilihan produk, ganti kode akses, cadangan"/></div>
   </div></div>
   <Status/></>;
}

function Input({jenis}:{jenis:Jenis}){
  const cfg=useOpsi(jenis),saya=ls('saya',{shift:'1',grup:'A',nama:''});
  const awal={tanggal:hariIni(),line:cfg.line[0],mix:cfg.mix,no:'001',shift:saya.shift,grup:saya.grup,produk:cfg.produk[0],
    kemasan:cfg.kemasan[0],berat:String(cfg.berat[0]),status:'Release',ket:''};
  const [f,setF]=useState({...awal,...ls('draft-'+jenis,{})});
  const [err,setErr]=useState('');const [ok,setOk]=useState('');
  useEffect(()=>simpan('draft-'+jenis,f),[f,jenis]); // isian tidak hilang
  const ada=useLiveQuery(()=>db.pallets.where({jenis,tanggal:f.tanggal}).toArray(),[jenis,f.tanggal],[] as Pallet[]);
  const nos=ada.map(p=>p.no),loncat=nomorLoncat(nos);
  const set=(k:string,v:string)=>setF(x=>({...x,[k]:v}));
  const gantiTanggal=async(v:string)=>{const a=await db.pallets.where({jenis,tanggal:v}).toArray();
    setF(x=>({...x,tanggal:v,no:pad(nomorBerikutnya(a.map(p=>p.no)),3)}))};
  const no=parseInt(f.no)||0;
  const kode=susunKode({tanggal:f.tanggal,plant:PLANT,line:f.line,mix:f.mix,no,shift:f.shift,grup:f.grup});
  const kirim=async()=>{
    if(no<1)return setErr('Nomor pallet harus diisi.');
    if(!/\d/.test(f.mix))return setErr('Isi nomor mix (angka).');
    if(!(parseFloat(f.berat)>0))return setErr('Berat harus diisi.');
    if(nos.includes(no))return setErr(`Nomor ${String(no).padStart(3,'0')} sudah ada pada tanggal produksi ini. Ubah nomornya.`);
    const now=Date.now();
    await db.pallets.add({id:crypto.randomUUID(),jenis,tanggal:f.tanggal,line:f.line,mix:f.mix.toUpperCase(),no,shift:+f.shift,grup:f.grup,
      produk:f.produk,material:cfg.material?.[f.produk]||'',kemasan:f.kemasan,berat:parseFloat(f.berat),status:f.status as Pallet['status'],ket:f.ket,checker:saya.nama,
      shiftSaya:saya.shift+saya.grup,sesiId:`${hariKerja(new Date(),saya.shift)}-${saya.shift}${saya.grup}-${saya.nama}`,waktuInput:now,waktuUbah:now,deviceId:deviceId(),...(emailSaya()?{akun:emailSaya()}:{})});
    catatTerakhir(jenis,f.produk);
    const dc=await db.dicari.where({jenis,tanggal:f.tanggal,no}).first();
    if(dc&&dc.status==='Dicari')await db.dicari.update(dc.id,{status:'Ditemukan'});
    setErr('');setOk('Tersimpan: pallet '+pad(no,3));setF(x=>({...x,no:pad(nomorTerdekat([...nos,no],no),3),status:'Release',ket:dc?'':x.ket}));
  };
  return <>
   <div className="split"><div className="kode a-kode">{kode}</div>
   <div className="k a-info" style={{fontSize:14}}>Hari ini {ada.length} tercatat · tertinggi {nos.length?Math.max(...nos):'-'}
     {loncat.length>0&&<> · dicari: {loncat.join(', ')}</>} · <a href="#/rekap">Rekap ›</a></div>
   <div className="a-msg">{ok&&<div className="ok">{ok}</div>}{err&&<div className="w">{err}</div>}</div>
   <div className="k a-form">
    <label>Tanggal produksi</label><input type="date" value={f.tanggal} onChange={e=>gantiTanggal(e.target.value)}/>
    <div className="g"><div><label>Line</label><Sel v={f.line} o={uni(cfg.line,f.line)} on={v=>set('line',v)}/></div>
    <div><label>Mix</label><MixInput jenis={jenis} v={f.mix} on={v=>set('mix',v)}/></div>
    <div><label>No. pallet</label><input inputMode="numeric" value={f.no} onChange={e=>set('no',e.target.value.replace(/\D/g,''))} onBlur={()=>f.no&&set('no',pad(parseInt(f.no)||0,3))}/></div>
    <div><label>Kode shift (label)</label><div className="g"><Sel v={f.shift} o={['1','2','3']} on={v=>set('shift',v)}/><Sel v={f.grup} o={['A','B','C','D']} on={v=>set('grup',v)}/></div></div></div>
    <label>Nama produk</label><ProdukPilih jenis={jenis} v={f.produk} list={uni(cfg.produk,f.produk)} material={cfg.material||{}} on={v=>set('produk',v)}/>
    
    <div className="g"><div><label>Kemasan</label><Sel v={f.kemasan} o={uni(cfg.kemasan,f.kemasan)} on={v=>set('kemasan',v)}/></div>
    <div><label>Berat (kg)</label><input inputMode="decimal" list={'b'+jenis} value={f.berat} onChange={e=>set('berat',e.target.value)}/>
     <datalist id={'b'+jenis}>{cfg.berat.map(b=><option key={b} value={b}/>)}</datalist></div></div>
    <label>Status</label><Status3 v={f.status} on={v=>set('status',v)}/>
    <label>Keterangan (opsional)</label><KetPilih v={f.ket} opsi={cfg.ket||[]} on={v=>set('ket',v)}/>
    
   </div>
   <div className="a-save"><button className="p" onClick={kirim}>Simpan &amp; pallet berikutnya</button><div className="hint">Data langsung tersimpan di HP, tidak perlu sinyal. Nomor pallet berikutnya terisi otomatis.</div></div></div></>;
}

function Rekap(){
  const saya=ls('saya',{shift:'1',grup:'A',nama:''});
  const hariIni=hariKerja(new Date(),saya.shift);
  const [j,setJ]=useState<Jenis>('Creamer');const [q,setQ]=useState('');const [t,setT]=useState(hariIni);
  const adm=adalahAdmin();const [edit,setEdit]=useState<Pallet|null>(null);
  const kunci=useLiveQuery(async()=>new Set((await db.sesi.toArray()).map(x=>x.id)),[],new Set<string>());
  const ps=useLiveQuery(()=>db.pallets.where('jenis').equals(j).filter(p=>(p.sesiId?p.sesiId.slice(0,10):p.tanggal)===t).toArray(),[j,t],[] as Pallet[]);
  const l=[...ps].filter(p=>!q||String(p.no).padStart(3,'0').includes(q)).sort((a,b)=>b.no-a.no);
  const loncat=useLiveQuery(async()=>{let n=0; // nomor loncat dihitung per tanggal produksi dari SEMUA pallet
    for(const d of [...new Set(ps.map(p=>p.tanggal))])n+=nomorLoncat((await db.pallets.where({jenis:j,tanggal:d}).toArray()).map(p=>p.no)).length;return n},[ps.map(p=>p.id).join()],0);
  const hit=(s:string)=>ps.filter(p=>p.status===s).length;
  return <>
   <div className="rk-top wide"><div>
   <div className="g tabs" style={{marginBottom:12}}>{(['Creamer','Kopi'] as Jenis[]).map(x=><button key={x} className={x===j?'p':''} onClick={()=>setJ(x)}>{x}</button>)}</div>
   <div className="k"><label>Hari kerja</label><input type="date" value={t} onChange={e=>setT(e.target.value)}/>
    <div className="hint">{t===hariIni?'Data hari kerja ini masih bisa diubah sampai Anda menekan Closing shift.':'Hari yang sudah lewat hanya bisa dilihat dan diunduh.'} Shift 3 yang lewat tengah malam ikut hari kerja saat shift dimulai.</div></div>
   </div><div>
   <div className="k"><b>Unduh Excel hari kerja {t}</b>
    <button className="p" style={{margin:'8px 0'}} onClick={()=>unduhExcel(j,t)}>Excel 1 hari penuh (semua shift)</button>
    {[...ps.reduce((m,p)=>p.sesiId?m.set(p.sesiId,(m.get(p.sesiId)||0)+1):m,new Map<string,number>())].map(([sid,n])=>
      <button key={sid} className="s" style={{marginBottom:6}} onClick={()=>unduhExcel(j,t,sid)}>Excel shift {sid.slice(11).replace('-',' · ')} ({n})</button>)}
    {ps.length===0&&<div className="hint">Tidak ada data pada hari kerja ini.</div>}</div>
   </div><div>
   <div className="k">{ps.length} pallet · tertinggi {ps.length?Math.max(...ps.map(p=>p.no)):'-'} · Release {hit('Release')} · Hold {hit('Hold')} · Reject {hit('Reject')} · loncat {loncat}</div>
   {t===hariIni&&<Menu p h="#/closing" t="Lanjut ke Closing shift" d="Tutup shift setelah semua data benar"/>}
   </div></div>
   
   <input className="wide search" placeholder="Cari nomor pallet" value={q} onChange={e=>setQ(e.target.value)} style={{marginBottom:12}}/>
   {l.map(p=>{const why=alasanKunci(p,kunci,hariIni),tutup=kunci.has(p.sesiId+'-'+p.jenis);return <div className={'k'+(edit?.id===p.id?' wide':'')} key={p.id}>
     <b style={{fontSize:18}}>{String(p.no).padStart(3,'0')}</b> · {p.produk}{p.material?` (${p.material})`:''}
     <div className="hint" style={{marginTop:2}}>{p.kemasan} {p.berat} kg · produksi {p.tanggal.slice(8)}/{p.tanggal.slice(5,7)} · <Badge s={p.status}/>{ps.filter(x=>x.no===p.no&&x.tanggal===p.tanggal).length>1&&<b style={{color:'#b00'}}> · BENTROK</b>}{p.koreksi&&<i> · Koreksi admin</i>} · oleh {p.checker||'-'}</div>
     {(adm||why==='')?<div style={{marginTop:8}}>
       {p.status!=='Release'&&!tutup&&<button className="s" onClick={()=>keRelease(p)}>Ubah ke Release</button>}
       <button className="s" onClick={()=>setEdit(p)}>Ubah</button>
       {!tutup&&<button className="s" onClick={()=>confirm('Hapus pallet '+String(p.no).padStart(3,'0')+'?')&&hapus(p)}>Hapus</button>}</div>
      :<div className="hint">Terkunci: {why}</div>}
     {edit?.id===p.id&&<Ubah key={p.id} inline p={p} admin={adm&&tutup} onDone={()=>setEdit(null)}/>}</div>})}</>;
}

function BerandaRoute(){return adalahAdmin()?<BerandaAdmin/>:<Home/>}

export default function App(){
  const [s,setS]=useState(location.hash.slice(2)||'home');
  useEffect(()=>{const h=()=>setS(location.hash.slice(2)||'home');addEventListener('hashchange',h);return()=>removeEventListener('hashchange',h)},[]);
  const [ok,setOk]=useState(!server);useEffect(()=>{pulihkanPeran().then(setOk)},[]);
  const {needRefresh:[nr],updateServiceWorker}=useRegisterSW();
  if(!ok)return <Login onOk={()=>{setOk(true);sinkron()}}/>;
  return <>{nr&&<div className="w" style={{margin:0,borderRadius:0}}>Versi baru tersedia. <button className="s" onClick={()=>updateServiceWorker(true)}>Muat ulang</button></div>}<header>{s!=='home'&&<a href="#/" style={{color:'#fff',marginRight:12}}>‹ Home</a>}Checker Entry FG{adalahAdmin()&&<span style={{opacity:.7}}> · Admin</span>}</header>
   <main className={'pg-'+s}>{s==='Creamer'||s==='Kopi'?<Input key={s} jenis={s}/>:s==='rekap'?<Rekap/>:s==='closing'?<Closing/>:s==='dicari'?<Dicari/>:s==='riwayat'?<Riwayat/>:s==='pengaturan'?<Pengaturan/>:s==='admin'?<Admin/>:<BerandaRoute/>}</main></>;
}
