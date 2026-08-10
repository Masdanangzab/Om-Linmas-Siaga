# OM LINMAS SIAGA — Versi PRO Cloud

**Sistem Informasi Manajemen, Monitoring dan Pelayanan Satlinmas Kabupaten Tanah Bumbu**

OM LINMAS SIAGA sekarang mendukung **penyimpanan cloud Supabase** dengan autentikasi operator, Row Level Security (RLS), sinkronisasi otomatis, serta fallback data lokal ketika koneksi internet terputus.

## Cara Menjalankan di Windows

1. Clone atau download repository ini.
2. Ekstrak seluruh file bila menggunakan Download ZIP.
3. Klik dua kali `START_APLIKASI.bat`.
4. Browser akan membuka `http://localhost:8088/cloud.html`.
5. Biarkan jendela server tetap terbuka selama aplikasi digunakan.

Jika Python tidak tersedia, launcher akan mencoba membuka `cloud.html` secara langsung. Untuk hasil terbaik, gunakan local HTTP server atau hosting HTTPS.

## Setup Cloud Gratis

Baca panduan lengkap pada:

**[`CLOUD_SETUP.md`](CLOUD_SETUP.md)**

Ringkasnya:

1. Buat project Supabase Free.
2. Jalankan `supabase/schema.sql` pada SQL Editor.
3. Buat akun operator pada Supabase Authentication.
4. Whitelist operator ke `public.app_users`.
5. Salin Project URL dan publishable/anon key.
6. Jalankan aplikasi dan masukkan konfigurasi pada halaman Cloud Setup.
7. Login sebagai operator.

> Jangan pernah menggunakan atau memasukkan `service_role` key ke browser/frontend.

## Arsitektur Cloud

```text
Browser / OM LINMAS SIAGA
          ↓
LocalStorage (cache/offline)
          ↓
js/cloud-sync.js
          ↓
Supabase Authentication + RLS
          ↓
PostgreSQL public.cloud_state
```

Perubahan data disimpan lokal terlebih dahulu lalu disinkronkan otomatis ke cloud. Perangkat lain yang login pada workspace yang sama akan mengambil versi cloud terbaru secara berkala.

## Modul yang Sudah Berfungsi

- Dashboard Utama & Command Center.
- Data Anggota: tambah, edit, hapus, filter, import CSV, export CSV, foto anggota.
- E-KTA: pilih anggota, edit data, foto, watermark, nomor registrasi, QR, verifikasi, print depan/belakang.
- Poskamling: tambah, edit, status, APAR, peta rawan, prioritas pembinaan.
- Penugasan Digital.
- Lapor Cepat dan GPS browser.
- LINMAS 6 SPM.
- LINMAS Academy.
- Statistik & Rekap.
- Administrasi & laporan.
- Backup/Restore JSON.
- PWA/offline shell.
- Cloud Sync Supabase.

## File Cloud Penting

```text
cloud.html
js/cloud-sync.js
supabase/schema.sql
CLOUD_SETUP.md
```

## Import Data Anggota

Format CSV dapat menggunakan pemisah titik koma (`;`) atau koma (`,`). Kolom minimal adalah **Nama** dan **NIK**.

Kolom yang dikenali antara lain:

- Nama
- NIK
- Alamat
- Desa/Kelurahan
- Kecamatan
- No HP
- No Registrasi
- Keterampilan/Kompetensi
- Status

## Keamanan

Cloud layer menggunakan:

- Supabase Authentication;
- whitelist operator `app_users`;
- RLS per workspace;
- publishable/anon key pada browser;
- bucket file private untuk tahap pengembangan penyimpanan foto/dokumen;
- tanpa service-role key di frontend.

Jangan mengaktifkan pendaftaran user publik untuk aplikasi kantor. Buat akun operator hanya melalui administrator Supabase.

## Catatan Arsitektur

Versi cloud saat ini menggunakan satu dokumen JSONB `cloud_state` per workspace agar aplikasi LocalStorage yang sudah ada dapat langsung digunakan secara online tanpa membongkar seluruh UI.

Untuk skala multi-user penuh Kabupaten → Kecamatan → Desa/Kelurahan, tahap berikutnya adalah migrasi data ke tabel relasional khusus seperti `members`, `poskamling`, `assignments`, `incident_reports`, `spm_monitoring`, `kta_print_logs`, dan `audit_logs` dengan RBAC per wilayah.
