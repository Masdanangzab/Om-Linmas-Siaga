# OM LINMAS SIAGA — Setup Cloud Gratis dengan Supabase

Versi cloud menggunakan **Supabase** sebagai penyimpanan data terpusat. Aplikasi lokal tetap bekerja sebagai cache/offline fallback, sedangkan perubahan data disinkronkan ke PostgreSQL Supabase ketika perangkat online.

## 1. Buat Project Supabase Gratis

1. Buka dashboard Supabase dan buat akun.
2. Buat **New Project**.
3. Pilih paket **Free**.
4. Isi nama project, misalnya `om-linmas-siaga`.
5. Simpan database password di tempat aman.
6. Tunggu project selesai dibuat.

## 2. Buat Database Aplikasi

1. Buka **SQL Editor** pada project Supabase.
2. Buka file repository `supabase/schema.sql`.
3. Salin seluruh isi file tersebut.
4. Jalankan di SQL Editor.

Script akan membuat:

- `public.app_users` — whitelist operator dan workspace;
- `public.cloud_state` — data aplikasi OM LINMAS SIAGA dalam JSONB;
- Row Level Security (RLS);
- policy akses berdasarkan user + workspace;
- bucket private `om-linmas-files` untuk pengembangan foto/dokumen.

## 3. Buat Akun Operator

1. Buka **Authentication → Users**.
2. Buat user baru dengan email operator dan password kuat.
3. Kembali ke **SQL Editor**.
4. Jalankan query berikut setelah mengganti email:

```sql
insert into public.app_users (user_id, workspace_id, role, active)
select id, 'tanah-bumbu', 'super_admin', true
from auth.users
where email = 'EMAIL-OPERATOR-ANDA'
on conflict (user_id) do update
set workspace_id = excluded.workspace_id,
    role = excluded.role,
    active = true;
```

Untuk operator lain, ulangi langkah di atas. Semua operator dengan `workspace_id = 'tanah-bumbu'` akan menggunakan data cloud yang sama.

## 4. Ambil Project URL dan Publishable Key

Pada dashboard Supabase buka pengaturan API project dan salin:

- **Project URL** — format `https://xxxx.supabase.co`
- **Publishable key** atau **anon key**

> Jangan gunakan `service_role` key di browser. Service role memiliki hak istimewa tinggi dan tidak boleh dipublikasikan.

## 5. Jalankan OM LINMAS SIAGA Cloud

Jika menggunakan Windows:

1. Jalankan `START_APLIKASI.bat`.
2. Browser akan membuka `http://localhost:8088/cloud.html`.
3. Pada halaman **Hubungkan penyimpanan cloud**, masukkan:
   - Project URL;
   - Publishable/anon key;
   - Workspace: `tanah-bumbu`.
4. Klik **Simpan & Hubungkan**.
5. Login menggunakan akun operator yang dibuat pada Supabase Authentication.

Konfigurasi Project URL dan publishable key disimpan hanya di browser perangkat, bukan di repository GitHub.

## 6. Cara Sinkronisasi Bekerja

Alur sistem:

```text
OM LINMAS SIAGA di browser
        ↓
LocalStorage / cache lokal
        ↓
cloud-sync.js
        ↓
Supabase Auth + RLS
        ↓
PostgreSQL cloud_state
```

Saat aplikasi melakukan perubahan data:

- data tetap disimpan lokal agar aplikasi responsif;
- perubahan didorong ke cloud secara otomatis;
- perangkat lain yang login pada workspace sama memeriksa pembaruan cloud secara berkala;
- bila ada versi cloud lebih baru, data lokal diperbarui dan aplikasi dimuat ulang;
- bila internet terputus, perubahan tetap tersimpan lokal dan akan disinkronkan setelah online kembali.

## 7. Mode Offline

Jika internet putus setelah aplikasi pernah digunakan:

- aplikasi utama tetap dapat memakai data LocalStorage;
- status cloud berubah menjadi **Offline**;
- perubahan menunggu jaringan kembali;
- ketika perangkat kembali online, sinkronisasi dijalankan kembali.

Gunakan menu **Backup JSON** sebagai cadangan tambahan, terutama sebelum perubahan besar.

## 8. Keamanan

Implementasi ini sudah menggunakan:

- Supabase Authentication;
- Row Level Security;
- whitelist `app_users`;
- pembatasan workspace;
- bucket file private;
- tidak menggunakan service-role key di frontend.

Untuk penggunaan kantor:

- jangan mengaktifkan pendaftaran user publik;
- buat akun operator hanya melalui Supabase Dashboard;
- gunakan password kuat;
- nonaktifkan operator yang sudah tidak berwenang dengan `active = false` pada `app_users`;
- jangan mengirim Project Database Password atau service-role key melalui WhatsApp/grup umum.

## 9. Catatan Arsitektur Versi Ini

Cloud Sync v1 menyimpan state aplikasi dalam satu record JSONB per workspace. Model ini dipilih agar versi aplikasi LocalStorage yang sudah ada dapat segera menjadi cloud-enabled tanpa merombak seluruh UI.

Untuk tahap produksi multi-user tingkat Kabupaten → Kecamatan → Desa/Kelurahan, pengembangan berikutnya sebaiknya memigrasikan masing-masing modul menjadi tabel relasional terpisah seperti:

- `members`;
- `poskamling`;
- `assignments`;
- `incident_reports`;
- `spm_monitoring`;
- `kta_print_logs`;
- `audit_logs`.

Dengan struktur tersebut, konflik edit antaroperator, RBAC per wilayah, audit trail dan statistik real-time dapat ditangani secara lebih presisi.
