// Fungsi murni: tanpa database, mudah diuji.
export type Jenis='Creamer'|'Kopi';
export const pad=(n:number,l=2)=>String(n).padStart(l,'0');
/** Susun kodefikasi: DD MM PLANT LINE MIX NOPALLET KODESHIFT */
export function susunKode(p:{tanggal:string;plant:string;line:string;mix:string;no:number;shift:number|string;grup:string}){
  const [,m,d]=p.tanggal.split('-');
  return [d,m,p.plant,p.line,p.mix.toUpperCase(),pad(p.no,3),`${p.shift}${p.grup}`].join(' ');
}
/** Nomor berikutnya = tertinggi + 1 (001 jika belum ada). */
export const nomorBerikutnya=(nos:number[])=>nos.length?Math.max(...nos)+1:1;
/** Nomor yang hilang antara 001 dan tertinggi (atau nomor terakhir dari produksi). */
export function nomorLoncat(nos:number[],terakhirProduksi=0){
  const max=Math.max(0,terakhirProduksi,...nos),ada=new Set(nos),h:number[]=[];
  for(let i=1;i<=max;i++)if(!ada.has(i))h.push(i);
  return h;
}
/** Nomor terdekat yang belum terisi SETELAH nomor yang baru disimpan (45 -> 46, atau 47 jika 46 sudah ada). */
export function nomorTerdekat(nos:number[],dari:number){const a=new Set(nos);let n=dari+1;while(a.has(n))n++;return n}
/** Tanggal hari kerja: Shift 3 sebelum jam 07:00 ikut hari kemarin. */
export const hariKerja=(now:Date,shift:string)=>(shift==='3'&&now.getHours()<7?new Date(now.getTime()-864e5):now).toLocaleDateString('sv');
