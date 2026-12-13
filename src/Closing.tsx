import {useState} from 'react';import {useLiveQuery} from 'dexie-react-hooks';
import {db,Pallet,Cari} from './db';import {Jenis,nomorLoncat,hariKerja,pad} from './lib/codes';import {unduhExcel} from './excel';import {keRelease,Badge} from './Admin';import {emailSaya} from './sync';
function ls<T>(k:string,d:T):T{try{const v=localStorage.getItem(k);return v?JSON.parse(v):d}catch{return d}}
export const Jn=({j,on}:{j:Jenis;on:(x:Jenis)=>void})=><div className="g wide tabs" style={{marginBottom:12}}>
 {(['Creamer','Kopi'] as Jenis[]).map(x=><button key={x} className={x===j?'p':''} onClick={()=>on(x)}>{x}</button>)}</div>;

export function Closing(){
  const saya=ls('saya',{shift:'1',grup:'A',nama:''});
  const [j,setJ]=useState<Jenis>('Creamer');const [ref,setRef]=useState<Record<string,string>>({});
  const [op,setOp]=useState('');const [err,setErr]=useState('');
  const sid=`${hariKerja(new Date(),saya.shift)}-${saya.shift}${saya.grup}-${saya.nama}`,key=sid+'-'+j;
  const ps=useLiveQuery(()=>db.pallets.where('sesiId').equals(sid).and(p=>p.jenis===j).toArray(),[sid,j],[] as Pallet[]);
  const ditutup=useLiveQuery(()=>db.sesi.get(key),[key]);
  const tgl=[...new Set(ps.map(p=>p.tanggal))];
  const semua=useLiveQuery(async()=>{const m:Record<string,number[]>={};
    for(const t of tgl)m[t]=(await db.pallets.where({jenis:j,tanggal:t}).toArray()).map(p=>p.no);return m},[j,tgl.join()],{} as Record<string,number[]>);
  const loncat=(t:string)=>nomorLoncat(semua[t]||[],parseInt(ref[t]||'0')||0);
  const tutup=async()=>{
    if(!op.trim())return setErr('Nama operator produksi wajib diisi.');
    for(const t of tgl)for(const n of loncat(t))
      if(!(await db.dicari.where({jenis:j,tanggal:t,no:n}).first()))
        await db.dicari.add({id:crypto.randomUUID(),jenis:j,tanggal:t,no:n,status:'Dicari',sejak:saya.shift+saya.grup,oleh:saya.nama});
    await db.sesi.put({id:key,sid,jenis:j,operator:op.trim(),jumlah:ps.length,ditutup:Date.now(),acuan:ref,...(emailSaya()?{akun:emailSaya()}:{})});setErr('');await unduhExcel(j,sid.slice(0,10),sid);
  };
  const bad=ps.filter(p=>p.status!=='Release'),jml=tgl.flatMap(loncat);
  return <><Jn j={j} on={setJ}/>
   <div className="k">Sesi {saya.shift}{saya.grup} {saya.nama} · {ps.length} pallet · tertinggi {ps.length?Math.max(...ps.map(p=>p.no)):'-'}</div>
   {ditutup?<div className="k">Sesi ini sudah ditutup ({new Date(ditutup.ditutup).toLocaleTimeString('id')}), operator: {ditutup.operator}. Entri terkunci.<button className="s" style={{marginLeft:8}} onClick={()=>unduhExcel(j,sid.slice(0,10),sid)}>Unduh Excel</button></div>:<>
   {jml.length>0&&<div className="w">{jml.length} nomor loncat: {jml.map(n=>pad(n,3)).join(', ')} belum terverifikasi</div>}
   {bad.length>0&&<div className="k"><b>Hold / Reject</b>{bad.map(p=><div key={p.id} style={{marginTop:8}}>{pad(p.no,3)} · {p.produk} · <Badge s={p.status}/>
     <button className="s" style={{marginLeft:8}} onClick={()=>keRelease(p)}>Ubah ke Release</button></div>)}</div>}
   {tgl.map(t=><div className="k" key={t}><label>Nomor pallet terakhir dari produksi ({t})</label>
     <input inputMode="numeric" placeholder={String(Math.max(0,...(semua[t]||[])))} value={ref[t]||''} onChange={e=>setRef({...ref,[t]:e.target.value.replace(/\D/g,'')})}/></div>)}
   <div className="k">Diterima FG dari produksi sebanyak {ps.length} pallet, tertanda operator produksi:
    <label>Nama operator produksi (wajib)</label><input value={op} onChange={e=>setOp(e.target.value)}/></div>
   {err&&<div className="w">{err}</div>}
   <button className="p" onClick={tutup}>Tutup shift &amp; unduh Excel</button></>}</>;
}

export function Dicari(){
  const saya=ls('saya',{shift:'1',grup:'A',nama:''});
  const l=useLiveQuery(()=>db.dicari.toArray(),[],[] as Cari[]);
  const aktif=l.filter(c=>c.status==='Dicari').sort((a,b)=>a.no-b.no),beres=l.filter(c=>c.status!=='Dicari');
  const temu=(c:Cari)=>{const k='draft-'+c.jenis;
    localStorage.setItem(k,JSON.stringify({...ls<Record<string,string>>(k,{}),tanggal:c.tanggal,no:pad(c.no,3),ket:`Ditemukan; dicari sejak Shift ${c.sejak}`}));
    location.hash='#/'+c.jenis};
  const selesai=async(c:Cari,alasan:string)=>{const catatan=prompt('Catatan (boleh kosong)')||'';
    await db.dicari.update(c.id,{status:'Selesai',alasan,catatan,selesaiOleh:saya.nama})};
  return <>{aktif.length===0&&<div className="k">Tidak ada pallet yang dicari.</div>}
   {aktif.map(c=><div className="k" key={c.id}><b>{pad(c.no,3)}</b> · {c.jenis} · produksi {c.tanggal}
    <div style={{fontSize:13}}>dicari sejak Shift {c.sejak} oleh {c.oleh||'-'}</div>
    <button className="p" style={{margin:'8px 0'}} onClick={()=>temu(c)}>Ditemukan, isi data</button>
    {['Rework produksi','Batal','Lainnya'].map(a=><button key={a} className="s" onClick={()=>selesai(c,a)}>{a}</button>)}</div>)}
   {beres.length>0&&<><b>Selesai</b>{beres.map(c=><div className="k" key={c.id}>{pad(c.no,3)} · {c.jenis} · {c.tanggal} · {c.status==='Ditemukan'?'Ditemukan':'Selesai - '+c.alasan}{c.catatan?` (${c.catatan})`:''}</div>)}</>}</>;
}
