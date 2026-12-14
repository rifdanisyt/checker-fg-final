import {useState} from 'react';
const ls=<T,>(k:string,d:T):T=>{try{const v=localStorage.getItem(k);return v?JSON.parse(v):d}catch{return d}};
/** Simpan produk yang baru dipakai (untuk tombol cepat). */
export function catatTerakhir(jenis:string,produk:string){
  const a=ls<string[]>('recent-'+jenis,[]).filter(x=>x!==produk);localStorage.setItem('recent-'+jenis,JSON.stringify([produk,...a].slice(0,8)));
}
/** Mix: nomor lewat keypad angka + huruf A-C (Creamer). Kopi hanya nomor 2 digit. */
export function MixInput({jenis,v,on}:{jenis:string;v:string;on:(x:string)=>void}){
  const m=/^(\d{0,2})([A-Za-z]?)/.exec(v||'')||[];const num=m[1]||'',huruf=(m[2]||'A').toUpperCase(),kopi=jenis==='Kopi';
  const buat=(n:string,h:string)=>kopi?n:n+h;
  return <div className="mixrow">
   <input inputMode="numeric" pattern="[0-9]*" maxLength={2} placeholder="01" value={num}
    onChange={e=>on(buat(e.target.value.replace(/\D/g,'').slice(0,2),huruf))} onBlur={()=>num.length===1&&on(buat('0'+num,huruf))}/>
   {!kopi&&<select value={huruf} onChange={e=>on(buat(num,e.target.value))}>{[...new Set(['A','B','C',huruf])].map(x=><option key={x}>{x}</option>)}</select>}
  </div>;
}
/** Keterangan: tombol cepat (Kosong, pilihan dari Pengaturan, Lainnya = ketik bebas). */
export function KetPilih({v,opsi,on}:{v:string;opsi:string[];on:(x:string)=>void}){
  const [lain,setLain]=useState(false);const bebas=lain||(v!==''&&!opsi.includes(v));
  return <div><div className="chips">
   <button type="button" className={'chip'+(v===''&&!bebas?' on':'')} onClick={()=>{setLain(false);on('')}}>Kosong</button>
   {opsi.map(x=><button type="button" key={x} className={'chip'+(v===x?' on':'')} onClick={()=>{setLain(false);on(x)}}>{x}</button>)}
   <button type="button" className={'chip'+(bebas?' on':'')} onClick={()=>{setLain(true);if(opsi.includes(v))on('')}}>Lainnya</button></div>
   {bebas&&<input style={{marginTop:8}} placeholder="Ketik keterangan" value={v} onChange={e=>on(e.target.value)}/>}</div>;
}
/** Pilih produk: daftar pendek tampil sebagai tombol; daftar panjang memakai pencarian + produk terakhir dipakai. */
export function ProdukPilih({jenis,v,list,material,on}:{jenis:string;v:string;list:string[];material:Record<string,string>;on:(x:string)=>void}){
  const [buka,setBuka]=useState(false);const [q,setQ]=useState('');
  const pilih=(x:string)=>{on(x);setBuka(false);setQ('')};
  if(list.length<=6)return <div><div className="chips">{list.map(x=><button type="button" key={x} className={'chip'+(x===v?' on':'')} onClick={()=>on(x)}>{x}</button>)}</div>
    <div className="hint">No. Material: <b>{material[v]||'-'}</b></div></div>;
  const terakhir=ls<string[]>('recent-'+jenis,[]).filter(x=>list.includes(x)).slice(0,5);
  const kata=q.trim().toLowerCase();
  const hasil=list.filter(x=>!kata||x.toLowerCase().includes(kata)||(material[x]||'').toLowerCase().includes(kata));
  return <div>
   <button type="button" className="pp" onClick={()=>setBuka(!buka)}><b>{v||'Pilih produk'}</b>
    <span className="d">{material[v]?'No. Material '+material[v]+' · ':''}{buka?'ketuk untuk menutup':'ketuk untuk mengganti'}</span></button>
   {!buka&&terakhir.length>0&&<><div className="hint">Terakhir dipakai:</div><div className="chips">{terakhir.map(x=><button type="button" key={x} className={'chip'+(x===v?' on':'')} onClick={()=>on(x)}>{x}</button>)}</div></>}
   {buka&&<div className="ppl"><input autoFocus placeholder="Ketik nama produk atau no. material" value={q} onChange={e=>setQ(e.target.value)}/>
    <div className="ppr">{hasil.map(x=><button type="button" key={x} onClick={()=>pilih(x)}>{x}{material[x]?' · '+material[x]:''}</button>)}
     {hasil.length===0&&<div className="hint" style={{padding:10}}>Tidak ditemukan.</div>}</div></div>}
  </div>;
}
