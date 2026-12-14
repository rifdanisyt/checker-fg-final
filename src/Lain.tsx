import {useState} from 'react';import {useLiveQuery} from 'dexie-react-hooks';
import {db,Pallet} from './db';import {Jenis,hariKerja} from './lib/codes';import {unduhExcel} from './excel';import {Jn} from './Closing';import {useOpsi,Opsi} from './opsi';import {kirimUlangSemua,sinkron,sb,server,gantiKode,emailSaya} from './sync';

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
   {server&&<GantiKode/>}<KelolaPilihan/><a className="b" href="#/admin">Mode Admin</a><div className="k"><b>Sinkronisasi</b><p style={{fontSize:13}}>Kalau data di HP ini belum muncul di perangkat lain, kirim ulang semua data.</p><button className="p" onClick={async()=>{await kirimUlangSemua();alert(await sinkron())}}>Kirim ulang semua data ke server</button>{server&&<button style={{marginTop:8}} onClick={async()=>{if(confirm('Keluar dari akun ini? Data di HP tidak dihapus.')){await sb!.auth.signOut();location.reload()}}}>Keluar / ganti akun</button>}</div><div className="k"><b>Uji coba</b><button style={{marginTop:8}} onClick={contoh}>Isi data contoh</button></div>
   <div className="k" style={{fontSize:13}}>Versi aplikasi 1.6.0 · Plant TGR2</div></>;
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
   <DaftarProduk o={o} simpan={(produk,material)=>db.opsi.put({...o,id:j,produk,material})}/>
   <Daftar judul="Kemasan" items={o.kemasan} simpan={s('kemasan')}/>
   <Daftar judul="Berat (kg)" items={o.berat} simpan={s('berat')} angka/>
   <Daftar judul="Line" items={o.line} simpan={s('line')}/>
   <Daftar judul="Pilihan keterangan (tombol cepat)" items={o.ket||[]} simpan={s('ket')}/>
   <p style={{fontSize:12}}>Ganti nama diproses saat Anda selesai mengetik dan pindah kolom. Pallet yang sudah tersimpan tidak ikut berubah.</p></div>;
}

/** Daftar produk beserta No. Material. Mengganti nama membawa No. Material-nya. */
function DaftarProduk({o,simpan}:{o:Opsi;simpan:(p:string[],m:Record<string,string>)=>void}){
  const [nb,setNb]=useState('');const [mb,setMb]=useState('');const mat=o.material||{};const [cari,setCari]=useState('');
  const cocok=(a:string)=>{const k=cari.trim().toLowerCase();return !k||a.toLowerCase().includes(k)||(mat[a]||'').toLowerCase().includes(k)};
  const ubah=(i:number,nama:string,m:string)=>{nama=nama.trim();m=m.trim();
    const p=[...o.produk],mm={...mat};delete mm[o.produk[i]];
    if(!nama)p.splice(i,1);
    else{if(p.some((x,j)=>j!==i&&x===nama))return;p[i]=nama;if(m)mm[nama]=m}
    simpan(p,mm)};
  const tambah=()=>{const n=nb.trim();if(!n||o.produk.includes(n))return;const mm={...mat};if(mb.trim())mm[n]=mb.trim();
    simpan([...o.produk,n],mm);setNb('');setMb('')};
  return <div style={{marginTop:12}}><label><b>Nama produk dan No. Material</b></label>{o.produk.length>6&&<input placeholder="Cari produk atau no. material" value={cari} onChange={e=>setCari(e.target.value)} style={{marginBottom:8}}/>}
   {o.produk.map((a,i)=>!cocok(a)?null:<div key={i+'|'+a+'|'+(mat[a]||'')} style={{display:'flex',gap:6,marginBottom:6}}>
     <input style={{flex:2}} defaultValue={a} onBlur={e=>e.target.value.trim()!==a&&ubah(i,e.target.value,mat[a]||'')}/>
     <input style={{flex:1}} placeholder="No. Material" defaultValue={mat[a]||''} onBlur={e=>e.target.value.trim()!==(mat[a]||'')&&ubah(i,a,e.target.value)}/>
     <button className="s" onClick={()=>confirm('Hapus "'+a+'" dari daftar?')&&ubah(i,'','')}>Hapus</button></div>)}
   <div style={{display:'flex',gap:6}}><input style={{flex:2}} placeholder="Produk baru" value={nb} onChange={e=>setNb(e.target.value)}/>
     <input style={{flex:1}} placeholder="No. Material" value={mb} onChange={e=>setMb(e.target.value)}/><button className="s" onClick={tambah}>Tambah</button></div></div>;
}

/** Ganti kode akses milik akun yang sedang masuk (checker atau admin). */
function GantiKode(){
  const [lama,setLama]=useState('');const [baru,setBaru]=useState('');const [ulang,setUlang]=useState('');const [pesan,setPesan]=useState('');
  const ganti=async()=>{
    if(baru.length<6)return setPesan('Kode baru minimal 6 karakter.');
    if(baru!==ulang)return setPesan('Pengulangan kode baru tidak sama.');
    setPesan('Memproses...');const e=await gantiKode(lama,baru);
    if(e)return setPesan(e);setLama('');setBaru('');setUlang('');setPesan('Kode akses berhasil diganti. Pakai kode baru saat masuk berikutnya.')};
  return <div className="k"><b>Ganti kode akses</b>
   <div className="hint">Untuk akun yang sedang masuk ({emailSaya()||'-'}). Kode tersimpan terenkripsi, jadi tidak bisa dilihat siapa pun, hanya bisa diganti.</div>
   <label>Kode lama</label><input type="password" value={lama} onChange={e=>setLama(e.target.value)}/>
   <label>Kode baru (minimal 6 karakter)</label><input type="password" value={baru} onChange={e=>setBaru(e.target.value)}/>
   <label>Ulangi kode baru</label><input type="password" value={ulang} onChange={e=>setUlang(e.target.value)}/>
   <button className="p" style={{marginTop:10}} onClick={ganti}>Ganti kode</button>{pesan&&<div className="hint">{pesan}</div>}</div>;
}
