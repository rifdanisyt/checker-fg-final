import {db,Pallet,Sesi,Cari} from './db';import {Jenis,susunKode} from './lib/codes';
/** Buat dan unduh Excel. hari = tanggal hari kerja; sid kosong = gabungan semua shift. */
export async function unduhExcel(jenis:Jenis,hari:string,sid?:string){
  const ps=(await db.pallets.where('jenis').equals(jenis).toArray()).filter(p=>p.sesiId?.startsWith(hari)&&(!sid||p.sesiId===sid))
    .sort((a,b)=>a.tanggal.localeCompare(b.tanggal)||a.no-b.no);
  const ses=(await db.sesi.toArray()).filter(s=>s.jenis===jenis&&s.sid.startsWith(hari)&&(!sid||s.sid===sid));
  const dc=(await db.dicari.toArray()).filter(c=>c.jenis===jenis);
  const buf=await buatExcel(jenis,hari,sid,ps,ses,dc);
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([buf],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}));
  a.download=`${jenis}_${hari}_${sid?'Shift'+sid.slice(11).replace('-','_'):'Harian'}.xlsx`;a.click();
}
/** Susun file xlsx tanpa mengunduh (bisa diuji). Rumus memakai fungsi standar agar sama di Excel dan LibreOffice. */
export async function buatExcel(jenis:Jenis,hari:string,sid:string|undefined,ps:Pallet[],ses:Sesi[],dc:Cari[]){
  const ExcelJS=(await import('exceljs')).default;
  const wb=new ExcelJS.Workbook();
  const head=(r:any)=>r.eachCell((c:any)=>{c.font={bold:true,color:{argb:'FFFFFFFF'}};c.fill={type:'pattern',pattern:'solid',fgColor:{argb:'FF1D2530'}}});
  // Lembar 1: Data Pallet (diurutkan tanggal produksi lalu nomor)
  const w1=wb.addWorksheet('Data Pallet',{views:[{state:'frozen',ySplit:3}]});
  w1.addRow([`Laporan Harian FG - ${jenis}`]);w1.addRow([`Hari kerja ${hari} · ${sid?'Shift '+sid.slice(11):'gabungan semua shift'}`]);
  w1.addRow(['No','Kodefikasi','Tgl Produksi','Line','Mix','No. Pallet','Kode Shift','Nama Produk','Kemasan','Berat (kg)','Status','Keterangan','Shift Checker','Checker','Waktu Input','Koreksi Admin','No. Material']);
  head(w1.getRow(3));
  ps.forEach((p,i)=>{const rw=w1.addRow([i+1,susunKode({tanggal:p.tanggal,plant:'TGR2',line:p.line,mix:p.mix,no:p.no,shift:p.shift,grup:p.grup}),p.tanggal,p.line,p.mix,p.no,
    `${p.shift}${p.grup}`,p.produk,p.kemasan,p.berat,p.status,p.ket,p.shiftSaya,p.checker,new Date(p.waktuInput).toLocaleString('id'),p.koreksi||'',p.material||'']);
    rw.getCell(11).fill={type:'pattern',pattern:'solid',fgColor:{argb:({Release:'FFC6EFCE',Hold:'FFFFE699',Reject:'FFF4B6B6'} as any)[p.status]}}});
  w1.autoFilter='A3:Q3';
  [5,28,12,6,6,9,9,14,10,9,9,18,10,12,18,14,14].forEach((w,i)=>w1.getColumn(i+1).width=w);
  const fill=(argb:string)=>({fill:{type:'pattern' as const,pattern:'solid' as const,bgColor:{argb}}});
  w1.addConditionalFormatting({ref:'K4:K2000',rules:[
    {type:'cellIs',operator:'equal',formulae:['"Release"'],priority:3,style:fill('FFC6EFCE')},
    {type:'cellIs',operator:'equal',formulae:['"Hold"'],priority:1,style:fill('FFFFE699')},
    {type:'cellIs',operator:'equal',formulae:['"Reject"'],priority:2,style:fill('FFF4B6B6')}]});
  // Lembar 2: Ringkasan (rumus + hasil hitung)
  const rg=(c:string)=>`'Data Pallet'!$${c}$4:$${c}$2000`;
  const w2=wb.addWorksheet('Ringkasan');w2.getColumn(1).width=34;[2,3,4,5,6].forEach(i=>w2.getColumn(i).width=12);
  w2.addRow(['Per shift']);w2.addRow(['Shift','Pallet','Total kg','Release','Hold','Reject']);head(w2.getRow(2));
  [1,2,3].forEach(s=>{const x=ps.filter(p=>p.shiftSaya.startsWith(String(s)));const n=(st:string)=>x.filter(p=>p.status===st).length,m=`LEFT(${rg('M')},1)="${s}"`;
    w2.addRow([`Shift ${s}`,{formula:`SUMPRODUCT(--(${m}))`,result:x.length},{formula:`SUMPRODUCT((${m})*${rg('J')})`,result:x.reduce((a,p)=>a+p.berat,0)},
      ...['Release','Hold','Reject'].map(st=>({formula:`SUMPRODUCT((${m})*(${rg('K')}="${st}"))`,result:n(st)}))])});
  w2.addRow(['Total',{formula:'SUM(B3:B5)',result:ps.length},{formula:'SUM(C3:C5)',result:ps.reduce((a,p)=>a+p.berat,0)},
    ...[4,5,6].map(c=>{const L='DEF'[c-4],st=['Release','Hold','Reject'][c-4];return {formula:`SUM(${L}3:${L}5)`,result:ps.filter(p=>p.status===st).length}})]);
  w2.addRow([]);w2.addRow(['Per produk + kemasan + berat','Pallet','Total kg']);head(w2.getRow(w2.rowCount));
  const grup=new Map<string,typeof ps>();ps.forEach(p=>{const k=[p.produk,p.kemasan,p.berat].join('|');grup.set(k,[...(grup.get(k)||[]),p])});
  grup.forEach((x,k)=>{const [a,b,c]=k.split('|');const cr=`${rg('H')},"${a}",${rg('I')},"${b}",${rg('J')},${c}`;
    w2.addRow([`${a} - ${b} - ${c} kg`,{formula:`COUNTIFS(${cr})`,result:x.length},{formula:`SUMIFS(${rg('J')},${cr})`,result:x.reduce((s,p)=>s+p.berat,0)}])});
  w2.addRow([]);w2.addRow(['Serah terima produksi','Operator','Diterima']);head(w2.getRow(w2.rowCount));
  ses.forEach(s=>w2.addRow([`Shift ${s.sid.slice(11)}`,s.operator,s.jumlah]));
  w2.addRow([]);w2.addRow(['Nomor pallet tertinggi',{formula:`MAX(${rg('F')})`,result:Math.max(0,...ps.map(p=>p.no))}]);
  w2.addRow(['Pallet masih dicari',dc.filter(c=>c.status==='Dicari').length]);
  // Lembar 3: Pallet Dicari
  const w3=wb.addWorksheet('Pallet Dicari');w3.addRow(['No. pallet','Tgl produksi','Dicari sejak','Dilaporkan oleh','Status','Diselesaikan oleh','Alasan/catatan']);head(w3.getRow(1));
  dc.forEach(c=>w3.addRow([String(c.no).padStart(3,'0'),c.tanggal,'Shift '+c.sejak,c.oleh,c.status==='Dicari'?'Masih dicari':c.status==='Ditemukan'?'Ditemukan':'Selesai - '+c.alasan,c.selesaiOleh||'',c.catatan||'']));
  w3.columns.forEach(c=>c.width=18);
  wb.eachSheet(ws=>{ws.pageSetup={orientation:'landscape',paperSize:9,fitToPage:true,fitToWidth:1,fitToHeight:0};
    ws.eachRow(r=>r.eachCell(c=>{c.font={...c.font,name:'Calibri'}}))});
  return wb.xlsx.writeBuffer();
}
