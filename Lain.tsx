import {useState} from 'react';import {useLiveQuery} from 'dexie-react-hooks';
import {db,Pallet} from './db';import {Jenis,hariKerja} from './lib/codes';import {unduhExcel} from './excel';import {Jn} from './Closing';import {useOpsi} from './opsi';import {kirimUlangSemua,sinkron} from './sync';

export function Riwayat(){
  const [j,setJ]=useState<Jenis>('Creamer');
  const ps=useLiveQuery(()=>db.pallets.where('jenis').equals(j).toArray(),[j],[] as Pallet[]);
  const hari=new Map<string,Map<string,number>>();
  ps.forEach(p=>{if(!p.sesiId)return;const h=p.sesiId.slice(0,10),m=hari.get(h)||new Map<string,number>();m.set(p.sesiId,(m.get(p.sesiId)||0)+1);hari.set(h,m)});
  return <><Jn j={j} on={setJ}/>{hari.size===0&&<div className="k">Belum ada data.</div>}
   {[...hari].sort((a,b)=>b[0].localeCompare(a[0])).map(([h,m])=><div className="k" key={h}>
    <b>{h}</b> · {[...m.values()].reduce((a,b)=>a+b,0)} pallet
    <button className="p" style={{margin:'8px 0'}} onClick={()=>unduhExcel(j,h)}>Unduh Excel hari ini (gabungan)</button>
    {[...m].map(([sid,n])=><button key={sid} className="s" onClick={()=>unduhExcel(j,h,sid)}>Excel Shift {sid.slice(11)} ({n})</button>)}</div>)}</>;
}

const unduhJson=(nama:string,d:unknown)=>{const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob([JSON.stringify(d)],{type:'application/json'}));a.download=nama;a.click()};

export function Pengaturan(){
  const [cad,setCad]=useState(localStorage.getItem('cadangan')||'belum pernah');
  const cadangan=async()=>{unduhJson(`cadangan-checker-fg-${new Date().toLocaleDateString('sv')}.json`,
    {pallets:await db.pallets.toArray(),sesi:await db.sesi.toArray(),dicari:await db.dicari.toArray()});
    const t=new Date().toLocaleString('id');localStorage.setItem('cadangan',t);setCad(t)};
  const contoh=async()=>{if(!confirm('Tambah 8 pallet Creamer contoh untuk hari ini?'))return;
    const s=JSON.parse(localStorage.getItem('saya')||'{"shift":"1","grup":"A","nama":""}'),now=Date.now();
    await db.pallets.bulkAdd([1,2,3,4,5,7,8,10].map(n=>({id:crypto.randomUUID(),jenis:'Creamer' as Jenis,tanggal:new Date().toLocaleDateString('sv'),
      line:'01',mix:'01A',no:n,shift:+s.shift,grup:s.grup,produk:'TRC 033',kemasan:n<6?'Big Bag':'Zak',berat:n<6?750:800,
      status:(n===4?'Hold':'Release') as Pallet['status'],ket:'',checker:s.nama,shiftSaya:s.shift+s.grup,
      sesiId:`${hariKerja(new Date(),s.shift)}-${s.shift}${s.grup}-${s.nama}`,waktuInput:now,waktuUbah:now,deviceId:'contoh'})))};
  return <><div className="k"><b>Cadangan data</b><p style={{fontSize:13}}>Terakhir: {cad}. Unduh sebelum ganti HP atau hapus data Chrome.</p>
    <button className="p" onClick={cadangan}>Unduh cadangan semua data</button></div>
   <KelolaPilihan/><a className="b" href="#/admin">Mode Admin</a><div className="k"><b>Sinkronisasi</b><p style={{fontSize:13}}>Kalau data di HP ini belum muncul di perangkat lain, kirim ulang semua data.</p><button className="p" onClick={async()=>{await kirimUlangSemua();alert(await sinkron())}}>Kirim ulang semua data ke server</button></div><div className="k"><b>Uji coba</b><button style={{marginTop:8}} onClick={contoh}>Isi data contoh</button></div>
   <div className="k" style={{fontSize:13}}>Versi aplikasi 1.1.1 · Plant TGR2</div></>;
}

function Daftar({judul,items,simpan,angka}:{judul:string;items:(string|number)[];simpan:(x:any[])=>void;angka?:boolean}){
  const [baru,setBaru]=useState('');
  const ubah=(i:number,v:string)=>{v=v.trim();const x=[...items];if(!v)x.splice(i,1);else x[i]=angka?parseFloat(v):v;simpan(x.filter(a=>a!==''&&!Number.isNaN(a)))};
  const tambah=()=>{const v=baru.trim();if(!v)return;const n=angka?parseFloat(v):v;if(Number.isNaN(n)||items.includes(n))return;simpan([...items,n]);setBaru('')};
  return <div style={{marginTop:12}}><label><b>{judul}</b></label>
   {items.map((a,i)=><div key={i+'-'+a} style={{display:'flex',gap:6,marginBottom:6}}>
     <input defaultValue={String(a)} onBlur={e=>e.target.value.trim()!==String(a)&&ubah(i,e.target.value)}/>
     <button className="s" onClick={()=>confirm('Hapus "'+a+'" dari daftar?')&&ubah(i,'')}>Hapus</button></div>)}
   <div style={{display:'flex',gap:6}}><input placeholder="Tambah baru" inputMode={angka?'decimal':'text'} value={baru} onChange={e=>setBaru(e.target.value)}/>
     <button className="s" onClick={tambah}>Tambah</button></div></div>;
}
/** Tambah, ganti nama, atau hapus pilihan produk, line, kemasan, dan berat. */
function KelolaPilihan(){
  const [j,setJ]=useState<Jenis>('Creamer');const o=useOpsi(j);
  const s=(k:string)=>(x:any[])=>db.opsi.put({...o,id:j,[k]:x});
  return <div className="k"><b>Pilihan isian</b><div style={{marginTop:8}}><Jn j={j} on={setJ}/></div>
   <Daftar judul="Nama produk" items={o.produk} simpan={s('produk')}/>
   <Daftar judul="Kemasan" items={o.kemasan} simpan={s('kemasan')}/>
   <Daftar judul="Berat (kg)" items={o.berat} simpan={s('berat')} angka/>
   <Daftar judul="Line" items={o.line} simpan={s('line')}/>
   <p style={{fontSize:12}}>Ganti nama diproses saat Anda selesai mengetik dan pindah kolom. Pallet yang sudah tersimpan tidak ikut berubah.</p></div>;
}
