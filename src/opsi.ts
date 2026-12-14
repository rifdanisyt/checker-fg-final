import {useLiveQuery} from 'dexie-react-hooks';import {db} from './db';import {Jenis} from './lib/codes';
export type Opsi={line:string[];kemasan:string[];berat:number[];produk:string[];mix:string;material:Record<string,string>;ket:string[]};
/** Pilihan bawaan; bisa diubah di Pengaturan (disimpan di HP dan ikut sinkron). */
export const BAWAAN:Record<Jenis,Opsi>={
  Creamer:{line:['01','02'],kemasan:['Big Bag','Zak'],berat:[750,800],produk:['TRC 033','TRC 035','TRC 093','Instan Tea','TRS 07'],mix:'01A',material:{},ket:['HF/M1','China']},
  Kopi:{line:['1E1','1E2'],kemasan:['Bag','Karton'],berat:[200,170],produk:['T630FL','T44 BC','Kopi Supremo'],mix:'01',material:{},ket:['HF/M1','China']}};
export function useOpsi(j:Jenis):Opsi{const o=useLiveQuery(()=>db.opsi.get(j),[j]);return {...BAWAAN[j],...(o||{})} as Opsi}
/** Pastikan nilai yang sedang dipilih tetap ada di daftar (mis. setelah nama produk diganti). */
export const uni=<T,>(a:T[],v:T)=>a.includes(v)?a:[v,...a];
