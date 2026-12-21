# Deployment — 21 Desember 2026

## URL

- Website: https://collections.wortelemes.com/belajar
- Admin: https://collections.wortelemes.com/belajar/admin
- Repository: https://github.com/davinmaritza/wortelemes-track
- Commit aplikasi yang diverifikasi: `bf3e67dd5f54c2859b7ef2650176451a84b3b776`, branch `master`.
- Vercel project: `wortelemes-track`, deployment produksi berstatus **Ready**. Push ke `master` memicu deployment melalui integrasi GitHub.

`belajar.wortelemes.com` masih merupakan nama rancangan: DNS belum tersedia dan domain itu belum terhubung ke proyek Vercel. Gunakan URL `/belajar` yang sudah aktif sampai subdomain dikonfigurasi.

## Konfigurasi dan bahan

- Migrasi tambahan `learning-schema.sql` sudah diterapkan dan kedua tabel belajar diverifikasi.
- Bucket R2 khusus **`wortelemes-learning`** dibuat dengan akses privat. Bucket media belajar wajib dikonfigurasi secara eksplisit; tidak ada fallback ke bucket gambar koleksi.
- Environment `R2_LEARNING_BUCKET_NAME` sudah dipasang pada produksi. CORS memuat origin produksi yang spesifik, tanpa wildcard.
- **114 file media**, total **497.515.841 byte**, sudah diunggah dan diverifikasi ukuran/jenisnya. Semua record media berstatus siap.
- **25 modul** tersedia sebagai **draf**, sehingga belum muncul bagi anggota keluarga. PDF dipakai bersama melalui referensi, bukan digandakan per bab.
- Arsip sumber, laporan biaya, catatan internal, dan environment tidak dipush ke GitHub dan tidak dikirim dalam paket deployment.

## Verifikasi live

- Halaman belajar dan admin mengembalikan HTTP 200 serta metadata/header noindex.
- Katalog dan media menolak akses tanpa login; HTML login tidak memuat isi katalog.
- Dua akun sementara dengan password berbeda berhasil login. Cookie sesi Secure/HttpOnly, draf tidak terlihat oleh anggota, dan akun anggota tidak dapat membuka fungsi admin.
- Pengiriman media melalui URL R2 sementara berhasil; HTTP Range mengembalikan 206 untuk pembacaan sebagian file.
- Penonaktifan satu akun menolak sesi yang sudah ada, sementara akun lain tetap dapat mengakses.
- Akun serta modul sementara pengujian sudah dihapus. Materi client tetap 25 draf dan 114 media, tanpa fixture pengujian yang tertinggal.
- Chromium mobile 390 × 844 pada URL produksi menampilkan login tanpa overflow horizontal atau runtime error JavaScript. Screenshot generik login tersedia di `mobile-preview.png`; tidak memuat akun atau materi berbayar.
- Sebelum push: 11 tes, lint, dan build produksi lolos. Pemeriksaan lokal juga mencakup enam lebar layar, metadata video, progres setelah reload, dan konfirmasi perubahan editor.

## Langkah pengelola

1. Masuk melalui halaman admin menggunakan PIN admin proyek yang sudah ada.
2. Buat akun keluarga permanen di tab **Akun keluarga**; berikan password kepada masing-masing anggota secara pribadi.
3. Tinjau materi, lengkapi isi dari HTML terbaru client bila diperlukan, lalu terbitkan modul yang siap.
4. Verifikasi playback/seek dan upload pada Safari iPhone fisik.
5. Jika memakai subdomain khusus, konfigurasikan DNS serta domain Vercel. CORS untuk rancangan `https://belajar.wortelemes.com` sudah disiapkan.

Progres belajar masih disimpan per akun pada browser perangkat, dengan cadangan JSON. Tidak ada klaim media offline, sinkronisasi progres server, DRM, atau jaminan bebas takedown. Hak penggunaan materi tetap mengikuti lisensinya.
