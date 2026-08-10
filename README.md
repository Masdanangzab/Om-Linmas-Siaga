# OM LINMAS SIAGA — Versi PRO 2.1

**Sistem Informasi Manajemen, Monitoring dan Pelayanan Satlinmas Kabupaten Tanah Bumbu**

## Cara Menjalankan di Windows

1. Clone atau download repository ini.
2. Klik dua kali `START_APLIKASI.bat`.
3. Browser akan membuka `http://localhost:8088/index.html`.
4. Biarkan jendela server tetap terbuka selama aplikasi digunakan.
5. Jika Python tidak terpasang, `index.html` tetap dapat dibuka langsung, tetapi mode PWA/offline installer terbatas.

## Modul yang Sudah Berfungsi

- Dashboard Utama & Command Center.
- Data Anggota: tambah, edit, hapus, filter, import CSV, export CSV, foto anggota.
- E-KTA: pilih anggota, edit data, foto, watermark, warna, nomor registrasi, QR online/fallback, verifikasi, print depan/belakang, riwayat cetak.
- Poskamling: tambah, edit, hapus, status, APAR, peta rawan, prioritas pembinaan, export CSV.
- Penugasan Digital: buat tugas, check-in personel, status selesai.
- Lapor Cepat: kejadian, GPS browser, dokumentasi, verifikasi di Command Center.
- LINMAS 6 SPM: checklist, skor kepatuhan, riwayat monitoring.
- LINMAS Academy: modul kompetensi dan riwayat pelatihan.
- Statistik & Rekap: kecamatan, indikator operasional, export CSV.
- Administrasi: cetak rekap/template dari data aplikasi.
- Backup/Restore JSON dan pengaturan role/operator.
- PWA/offline shell saat dijalankan melalui HTTP/HTTPS.

## Penyimpanan

Versi ini adalah aplikasi operator tunggal/offline-first. Data tersimpan pada LocalStorage browser yang digunakan. Gunakan menu Backup JSON secara berkala.

## Import Data Anggota

Format CSV dapat menggunakan pemisah titik koma (`;`) atau koma (`,`). Kolom minimal: **Nama** dan **NIK**. Kolom yang dikenali: Nama, NIK, Alamat, Desa/Kelurahan, Kecamatan, No HP, No Registrasi, Keterampilan/Kompetensi, Status.

## Catatan Penggunaan Resmi Multi-User

Untuk digunakan serentak oleh Kabupaten, Kecamatan, Desa/Kelurahan dan anggota melalui banyak perangkat, versi selanjutnya perlu backend/database server seperti PostgreSQL/Supabase, autentikasi server-side, audit log, penyimpanan foto/dokumen cloud, dan URL verifikasi QR publik.
