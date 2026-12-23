# Catatan Project

Aplikasi web untuk mencatat project di berbagai tempat: tanggal berangkat dan pulang, dana kantor dan pengeluaran, catatan harian, foto, deadline, evaluasi, resume bulanan dan tahunan, serta laporan dengan format sendiri. Tanpa server. Data disimpan di browser dan di Google Drive masing-masing pengguna.

## Menyalakan web (GitHub Pages)

1. Buka **Settings**, lalu **Pages** di repository ini.
2. Pada **Source** pilih **Deploy from a branch**, lalu branch **main** dan folder **/ (root)**. Simpan.
3. Setelah satu dua menit, web tersedia di `https://<nama-akun>.github.io/<nama-repo>/`.

## Menyalakan Google Drive (sekali saja, oleh pemilik aplikasi)

1. Buka <https://console.cloud.google.com> dan buat project baru.
2. Di **APIs & Services**, buka **Library**, cari **Google Drive API**, lalu klik **Enable**.
3. Buka **Google Auth Platform**, isi nama aplikasi dan email, lalu pilih audience **External**.
4. Di **Data Access**, tambahkan scope `https://www.googleapis.com/auth/drive.file`.
5. Di **Clients**, buat client dengan tipe **Web application**:
   - **Authorized JavaScript origins**: `https://<nama-akun>.github.io`
   - **Authorized redirect URIs**: `https://<nama-akun>.github.io/<nama-repo>/` (garis miring di akhir harus ada)
6. Di **Audience**, klik **Publish app** supaya orang lain bisa login.
7. Salin Client ID ke `config.js`.

Client ID bukan rahasia. Jangan pernah memasukkan **client secret** ke repository; aplikasi ini tidak memakainya.

## Format laporan sendiri

Upload `.docx` atau `.xlsx` di tab **Laporan** atau **Drive**. Aplikasi menebak letak isian dari label dan judul kolom, dan hasil tebakannya bisa diubah dengan mengetuk kotak. Bisa juga menulis penanda langsung di format, misalnya `{{nama_project}}`, `{{lokasi}}`, `{{tanggal}}`, `{{foto}}`, `{{keterangan}}`, `{{no}}`. Penanda lain, seperti `{{No Kontrak}}`, menjadi isian khusus yang diisi per project.

## Komponen pihak ketiga

JSZip (MIT), docx-preview (Apache-2.0), dan font Overpass (OFL).
