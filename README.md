# Catatan Project

Aplikasi web untuk mencatat project di berbagai tempat: tanggal berangkat dan pulang, dana kantor dan pengeluaran, catatan harian, foto, kontak, deadline, evaluasi, resume bulanan dan tahunan, serta laporan Word, Excel, atau PowerPoint dengan format sendiri. Tanpa server. Data disimpan di browser dan di Google Drive masing-masing pengguna.

## Halaman awal

Halaman awal merangkum semua project: tombol **Project baru**, jumlah project yang berjalan, akan datang, dan selesai, lalu isi masing-masing. Di bawahnya ada sisa dana kantor dan pengeluaran gabungan, pekerjaan yang belum selesai, email penting, dan project yang sudah selesai.

## Kalender dan cuti

Tab **Kalender** menampilkan project, cuti, deadline, dan catatan harian dalam satu bulan. Ketuk tanggalnya untuk melihat yang dilakukan dan rencananya. Di bawahnya ada kegiatan berikutnya dan ringkasan yang sudah dilakukan.

Tab **Cuti** dipakai untuk mengisi jadwal cuti. Tanggalnya langsung dicek dengan jadwal project. Kalau bentrok, aplikasi menawarkan tanggal kosong terdekat atau membantu mengirim pemberitahuan lewat WhatsApp atau email. Pengecekan yang sama muncul saat membuat atau mengubah project.

## Tiket

Tab **Tiket** dipakai untuk mencari tiket kereta, bus, dan pesawat. Isi asal, tujuan, tanggal, dan penumpang sekali, lalu buka di Traveloka atau tiket.com dengan isian yang sama. Di HP, tombolnya pindah ke aplikasinya, atau ke webnya kalau aplikasinya belum terpasang. Tempat dan tanggalnya bisa diambil langsung dari project. Rute kereta lokal diarahkan ke KAI.

Aplikasi ini tidak menjual tiket dan tidak terhubung dengan akun di situs tersebut. Daftar stasiun, bandara, dan kota ada di `tempat.js`, sedangkan bentuk alamat pencariannya ada di `tiket.js`.

## Kontak darurat

Tab **Darurat** berisi nomor darurat nasional dan tempat terdekat dari lokasi project: rumah sakit, puskesmas, apotek, ambulans, polisi, pemadam kebakaran, SAR, bengkel, derek, serta rental mobil dan motor. Daftarnya ikut berganti kalau projectnya berganti, atau mengikuti posisi perangkat lewat tombol **Pakai lokasiku sekarang**.

Datanya tersimpan di folder `darurat/`, jadi lokasi pengguna tidak dikirim ke layanan lain. Isinya sekitar 41 ribu tempat di seluruh Indonesia. Data untuk project yang berjalan dan yang akan datang disimpan di perangkat supaya tetap bisa dibuka tanpa sinyal. Kalau isi folder ini diperbarui, naikkan angka pada `SIMPAN` di `darurat.js`.

Sumber data: [Overture Maps Foundation](https://overturemaps.org), rilis 2026-12-16. Data tempat berasal dari Meta, Microsoft, Foursquare, dan lainnya (CDLA Permissive 2.0 dan Apache 2.0). Nama daerah berasal dari © kontributor [OpenStreetMap](https://www.openstreetmap.org/copyright) (ODbL). Data sudah disaring dan diringkas, tetapi tetap bisa ada nomor yang sudah berganti.

## Menyalakan web (GitHub Pages)

1. Buka **Settings**, lalu **Pages** di repository ini.
2. Pada **Source** pilih **Deploy from a branch**, lalu branch **main** dan folder **/ (root)**. Simpan.
3. Setelah satu dua menit, web tersedia di `https://claulat11-lab.github.io/catatan-project/`.

## Menyalakan Google Drive (sekali saja, oleh pemilik aplikasi)

1. Buka <https://console.cloud.google.com> dan buat project baru.
2. Di **APIs & Services**, buka **Library**, cari **Google Drive API**, lalu klik **Enable**.
3. Buka **Google Auth Platform**, isi nama aplikasi dan email, lalu pilih audience **External**.
4. Di **Data Access**, tambahkan scope `https://www.googleapis.com/auth/drive.file`.
5. Di **Clients**, buat client dengan tipe **Web application**:
   - **Authorized JavaScript origins**: `https://claulat11-lab.github.io`
   - **Authorized redirect URIs**: `https://claulat11-lab.github.io/catatan-project/` (garis miring di akhir harus ada)
6. Di **Branding**, isi **Application home page** dengan `https://claulat11-lab.github.io/catatan-project/`, **privacy policy link** dengan `https://claulat11-lab.github.io/catatan-project/privasi.html`, dan **Authorized domains** dengan `claulat11-lab.github.io`. Setelah itu, di **Audience**, klik **Publish app** supaya orang lain bisa login.
7. Salin Client ID ke `config.js`.

Client ID bukan rahasia. Jangan pernah memasukkan **client secret** ke repository; aplikasi ini tidak memakainya.

## Menyalakan Email penting (opsional)

1. Di **Library**, aktifkan juga **Gmail API**.
2. Di **Data Access**, tambahkan scope `https://www.googleapis.com/auth/gmail.readonly`.

Google menggolongkan izin membaca Gmail sebagai izin terbatas. Selama aplikasi belum diverifikasi Google, izin ini hanya bisa dipakai paling banyak 100 pengguna dan layar login menampilkan peringatan. Fitur lain tidak terpengaruh, karena izin Gmail baru diminta saat pengguna menekan **Izinkan membaca Gmail**.

## Reimburse

Setiap pengeluaran dicatat sebagai **Kantor** (memakai dana kantor) atau **Reimburse** (memakai uang pribadi dulu). Bukti reimburse boleh catatan saja, foto bon, atau PDF nota. Reimburse masuk ke total pengeluaran project, tetapi tidak mengurangi sisa dana kantor.

Semua reimburse dari semua project terkumpul di halaman **Reimburse** dan di satu file `Reimburse.xlsx`: daftar beserta statusnya, jumlah per project, dan gambar bonnya. File ini ditulis ulang dari aplikasi setiap kali datanya berubah.

## Susunan folder di Google Drive

```
Catatan Project/
  Reimburse.xlsx                     semua reimburse dari semua project
  <nama project> - <tempat>/
    Catatan harian - <nama project>  Google Dokumen
    Keuangan - <nama project>        Google Spreadsheet
    Foto/
      <tanggal>/                     foto kegiatan dan bon hari itu
      Foto <tanggal>.xlsx            foto dan keterangannya, satu file per hari
    Nota/                            PDF nota
  Laporan/                           laporan yang disimpan atau dikirim
  Format laporan/                    format yang diupload
  data-aplikasi (jangan dihapus).json
```

## Laporan otomatis

Di tab **Laporan**, pilih bentuknya (Word, Excel, atau PowerPoint), lalu pilih formatnya: dibuatkan otomatis atau pakai format sendiri. Excel otomatis berisi lembar Ringkasan, Keuangan, Catatan harian, Foto, dan Pekerjaan. Totalnya memakai rumus, jadi tetap terhitung saat angkanya diubah. Laporan email otomatis juga bisa dikirim dalam satu bentuk atau lebih.

## Ubah bentuk file

Menu **Ubah file** mengubah PDF, Word, Excel, dan PowerPoint ke bentuk lain, termasuk `.doc`, `.xls`, dan `.ppt`. Tampilan yang rumit bisa sedikit berubah, dan dari grafik Excel hanya batang satu seri yang ikut terbawa.

## Format laporan sendiri

Upload `.docx`, `.xlsx`, atau `.pptx` di tab **Laporan** atau **Drive**. PDF, `.doc`, `.xls`, dan `.ppt` diubah dulu secara otomatis. Aplikasi menebak letak isian dari label, judul kolom, dan kotak foto, dan hasil tebakannya bisa diubah dengan mengetuk kotak. Bisa juga menulis penanda langsung di format, misalnya `{{nama_project}}`, `{{lokasi}}`, `{{tanggal}}`, `{{foto}}`, `{{keterangan}}`, `{{no}}`. Penanda lain, seperti `{{No Kontrak}}`, menjadi isian khusus yang diisi per project.

## Komponen pihak ketiga

JSZip (MIT), docx-preview (Apache-2.0), PDF.js (Apache-2.0), PptxGenJS (MIT), SheetJS Community Edition (Apache-2.0), dan font Plus Jakarta Sans (OFL).
