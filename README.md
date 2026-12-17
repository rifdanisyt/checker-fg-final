# Checker Entry FG (versi 1.7)

Aplikasi HP pengganti buku besar checker entry gudang FG (Creamer dan Kopi). Bisa dipakai tanpa sinyal; data tersinkron antar HP lewat Supabase (gratis).

## 1. Menjalankan di komputer (Windows 11)
1. Pasang Node.js LTS dari nodejs.org (program pendukung).
2. Ekstrak ZIP, buka folder `checker-fg`, klik bilah alamat, ketik `cmd`, Enter.
3. `npm install` (tunggu selesai), lalu `npm test`, lalu `npm run dev`. Buka alamat yang muncul di Chrome.
4. Uji di HP: satu Wi-Fi, buka alamat "Network" di Chrome HP. Di Pengaturan ada **Isi data contoh**.
Tanpa langkah Supabase di bawah, aplikasi jalan dalam **mode lokal** (satu HP, tanpa kode akses).

## 2. Menyiapkan Supabase (sekali saja)
1. Daftar di supabase.com, **New project** (catat password database).
2. Menu **SQL Editor** > New query > tempel seluruh isi `supabase.sql` > **Run**.
3. Menu **Authentication > Users > Add user > Create new user**, centang **Auto Confirm User**:
   - empat akun checker: `checker1@checkerfg.app` sampai `checker4@checkerfg.app`, masing-masing dengan kode akses sendiri (min. 6 karakter). Nama yang tampil di layar masuk bisa diganti di `src/akun.ts`
   - email `admin@checkerfg.app`, password = **kode admin** (min. 6 karakter, beda dari PIN)
4. **Authentication > Sign In / Providers**: matikan **Allow new users to sign up** (supaya orang lain tidak bisa mendaftar sendiri).
5. **Project Settings > API**: salin **Project URL** dan **anon public key**, tempel ke `src/config.ts` (URL_SUPABASE dan KUNCI_PUBLIK).
   *Kunci ini memang terlihat di kode dan itu normal: ibarat alamat gedung. Yang menjaga data adalah aturan di database; tanpa kode akses data tidak bisa dibaca atau ditulis.*
6. Ganti kode kapan saja: Authentication > Users > pilih akun > **Send password recovery** / edit password.
7. Paket gratis Supabase **menjeda proyek yang seminggu tidak dipakai**. Kalau terjeda, buka supabase.com > proyek > **Restore project**. Unduh **cadangan** di Pengaturan secara berkala.

## 3. Taruh di GitHub (GitHub Desktop)
1. File > Add local repository > folder `checker-fg` (jika diminta, buat repository baru; cabang `main`). Commit, lalu **Publish repository**.
2. github.com > repository > Settings > Pages > Source: **GitHub Actions**. Tunggu 2-3 menit (tab Actions).
3. Alamat aplikasi: `https://NAMAANDA.github.io/NAMA-REPO/`.
4. Di HP: buka alamat itu di Chrome > menu titik tiga > **Tambahkan ke layar utama**.
5. Pembaruan: ubah file, Commit + Push di GitHub Desktop. Aplikasi menampilkan **"Versi baru tersedia"**, ketuk **Muat ulang**.

## 4. Cara kerja singkat
- **Rekap:** tombol **Lanjut ke Closing** ada di Rekap. **Ubah** bisa mengganti semua isian (tanggal produksi, line, mix, nomor, kode shift, produk, kemasan, berat, status, keterangan).
- **Pengaturan > Pilihan isian:** tambah, ganti nama, atau hapus produk, kemasan, berat, dan line untuk Creamer dan Kopi. Ikut tersinkron ke HP lain. Pallet lama tidak ikut berubah kalau nama diganti.
- **Kode akses:** checker memasukkan PIN sekali per HP. Nama checker dipilih di Shift saya.
- **Sinkron:** data masuk antrean di HP, dikirim saat ada sinyal, ditarik saat aplikasi dibuka, tiap 30 detik, dan saat online lagi. Status ada di Home.
- **Nomor dobel dari dua HP** ditandai **BENTROK** di Rekap; selesaikan dengan Ubah atau Hapus.
- **Penguncian:** pallet milik sesi yang sudah ditutup hanya bisa diubah akun admin; aturan ini dipaksa database (`supabase.sql`). Dalam mode lokal penguncian hanya di aplikasi.
- **Admin:** Pengaturan > Mode Admin > kode admin. Pilih sesi: Ubah pallet (alasan wajib, ditandai "Koreksi admin" di Rekap dan Excel) atau Buka kembali shift (alasan wajib). Semua tercatat di Catatan perubahan.

## Masuk sebagai Admin dan unduh Excel hari sebelumnya
- Layar masuk punya pilihan **Checker** (pilih nama + kode akses) dan **Admin** (kode admin). Admin langsung melihat tombol Mode Admin di Home dan bisa mengubah pallet di sesi yang sudah ditutup (alasan wajib).
- Di **Rekap**, pilih hari kerja, lalu unduh **Excel 1 hari penuh** (semua shift) atau **Excel per shift per checker** untuk hari yang dipilih.
- File Excel memakai rumus standar. Hasil perhitungannya sudah diperiksa dengan LibreOffice Calc (tanpa error) dan sama dengan yang tampil di Excel.

## Aturan akses (versi 1.7)
- **Satu orang satu akun.** Checker hanya bisa mengubah atau menghapus pallet yang ia isi sendiri. Pallet akun lain terkunci (aturan ini dipaksa database lewat `supabase-update-1.4.sql`).
- **Data terkunci** bila: shift sudah di-closing, atau hari kerja sudah berganti. Setelah itu checker hanya bisa melihat dan mengunduh Excel (milik sendiri atau satu hari penuh).
- **Admin** punya beranda sendiri (tanpa isian data): Koreksi data, Rekap semua hari, Riwayat dan Excel, Pallet Dicari, Pengaturan. Hanya admin yang bisa mengubah data yang sudah terkunci (alasan wajib, tercatat).
- **Ganti kode akses:** Pengaturan > Ganti kode akses (untuk akun yang sedang masuk). Kode tidak bisa dilihat siapa pun, bahkan di Supabase; hanya bisa diganti. Kalau lupa kode: di Supabase buka Authentication > Users, hapus akunnya, lalu buat lagi dengan email yang sama dan kode baru (centang Auto Confirm User).

## Memasang pembaruan 1.4
1. Jalankan isi `supabase-update-1.4.sql` di Supabase > SQL Editor (sekali saja).
2. Timpa file aplikasi, Commit, Push (lihat bagian 3 di atas).

## Tampilan laptop (versi 1.7)
Di layar lebar (laptop atau komputer) tampilan menyesuaikan: beranda dan menu tersusun dalam beberapa kolom, daftar Rekap tampil sebagai kartu berkolom, dan layar Input terbagi dua (kode dan tombol simpan di kiri, isian di kanan). Di HP tampilan tetap satu kolom seperti biasa.

## Pembaruan 1.6
- **Mix:** Creamer = nomor (keypad angka, 2 digit) + huruf A/B/C lewat pilihan; Kopi = nomor 2 digit saja.
- **Ubah di Rekap:** form terbuka tepat di bawah pallet yang dipilih (tidak perlu menggulir ke atas), dan isinya selalu sesuai pallet yang diketuk.
- **Keterangan:** tombol cepat Kosong, HF/M1, China, dan Lainnya (ketik bebas). Daftar tombol bisa diubah di Pengaturan > Pilihan keterangan.
- **Pilih produk:** daftar pendek tampil sebagai tombol. Daftar panjang (lebih dari 6 produk) memakai kolom pencarian (nama atau no. material) dan tombol "Terakhir dipakai". Di Pengaturan, daftar produk juga punya kolom cari.

## Excel per produk (versi 1.7)
File Excel sekarang berisi satu lembar untuk **tiap produk** (misalnya lembar "TRC 033" dan "TRC 035"), ditambah lembar **Ringkasan** di depan (jumlah per shift dan per produk, menjumlahkan semua lembar produk) dan **Pallet Dicari** di belakang. Nama lembar mengikuti nama produk (karakter yang tidak boleh dipakai Excel diganti tanda minus, maksimal 31 karakter).
