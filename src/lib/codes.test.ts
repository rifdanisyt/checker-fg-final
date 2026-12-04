import {test,expect} from 'vitest';import {susunKode,nomorBerikutnya,nomorLoncat,nomorTerdekat,hariKerja} from './codes';
test('kode creamer',()=>expect(susunKode({tanggal:'2026-12-01',plant:'TGR2',line:'02',mix:'01a',no:1,shift:1,grup:'A'})).toBe('01 12 TGR2 02 01A 001 1A'));
test('kode kopi',()=>expect(susunKode({tanggal:'2026-12-03',plant:'TGR2',line:'1E1',mix:'01',no:1,shift:1,grup:'A'})).toBe('03 12 TGR2 1E1 01 001 1A'));
test('nomor berikutnya',()=>{expect(nomorBerikutnya([])).toBe(1);expect(nomorBerikutnya([1,5,3])).toBe(6)});
test('loncat',()=>{expect(nomorLoncat([1,2,5])).toEqual([3,4]);expect(nomorLoncat([1,2],4)).toEqual([3,4])});
test('nomor terdekat',()=>{expect(nomorTerdekat([1,2,45],45)).toBe(46);expect(nomorTerdekat([45,46,90],45)).toBe(47)});
test('hari kerja shift 3 lewat tengah malam',()=>{
  expect(hariKerja(new Date(2026,11,5,2,0),'3')).toBe('2026-12-04');
  expect(hariKerja(new Date(2026,11,4,23,30),'3')).toBe('2026-12-04');
  expect(hariKerja(new Date(2026,11,5,8,0),'1')).toBe('2026-12-05');
});
