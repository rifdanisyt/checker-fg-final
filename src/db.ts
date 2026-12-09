import Dexie,{Table} from 'dexie';import {Jenis} from './lib/codes';
export interface Pallet{id:string;jenis:Jenis;tanggal:string;line:string;mix:string;no:number;shift:number;grup:string;
produk:string;kemasan:string;berat:number;status:'Release'|'Hold'|'Reject';ket:string;checker:string;shiftSaya:string;sesiId?:string;
waktuInput:number;waktuUbah:number;deviceId:string;koreksi?:string;material?:string;akun?:string}
/** Sesi shift yang sudah ditutup (id = sesiId-jenis). Entri sesi tertutup terkunci. */
export interface Sesi{id:string;sid:string;jenis:Jenis;operator:string;jumlah:number;ditutup:number;acuan:Record<string,string>;akun?:string}
/** Item Pallet Dicari, terikat (jenis, tanggal produksi, nomor). */
export interface Cari{id:string;jenis:Jenis;tanggal:string;no:number;status:'Dicari'|'Ditemukan'|'Selesai';sejak:string;oleh:string;alasan?:string;catatan?:string;selesaiOleh?:string}
/** Catatan perubahan: siapa, kapan, alasan, nilai lama, nilai baru. */
export interface Chlog{id:string;pid:string;who:string;waktu:number;alasan:string;lama:any;baru:any}
export interface Outbox{k:string;tbl:string;id:string;op:string;ts:number}
class DB extends Dexie{pallets!:Table<Pallet,string>;sesi!:Table<Sesi,string>;dicari!:Table<Cari,string>;chlog!:Table<Chlog,string>;outbox!:Table<Outbox,string>;opsi!:Table<any,string>;
constructor(){super('checker-fg');
 this.version(1).stores({pallets:'id,jenis,[jenis+tanggal]'});
 this.version(2).stores({pallets:'id,jenis,sesiId,tanggal,[jenis+tanggal]',sesi:'id',dicari:'id,status,[jenis+tanggal+no]'});
 this.version(3).stores({chlog:'id,pid,waktu',outbox:'k'});
 this.version(4).stores({opsi:'id'})}}
export const db=new DB();
