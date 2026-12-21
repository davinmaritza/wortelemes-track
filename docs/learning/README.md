# Wortelemes — ruang belajar keluarga

## Scope yang disepakati

Permintaan client Desember 2026: belajar bahasa Jepang melalui HP (prioritas Android dan iPhone), akun dan password berbeda untuk setiap anggota keluarga, pengelolaan materi manual, serta penyimpanan sekitar 1 GB. Penawaran desain 3D dari Seinsui tidak termasuk scope.

Implementasi berada di `/belajar`, admin di `/belajar/admin`. Root subdomain dapat diarahkan ke modul ini melalui `LEARNING_HOST` (rancangan awal `belajar.wortelemes.com`; nama belum dikonfirmasi). Halaman koleksi yang sudah ada tetap menggunakan root domain deployment koleksi.

## Perilaku

- Login anggota memakai email dan password melalui Supabase Auth. Pengelola juga dapat masuk memakai username **`admin`**. Tidak ada pendaftaran publik. Pengelola membuat akun, mereset password anggota, dan mengaktifkan/menonaktifkan akses melalui tab **Akun keluarga**.
- Setiap akun dapat mengganti password sendiri melalui **Akun → Akun saya → Ganti password**, dengan password saat ini dan konfirmasi password baru (12–128 karakter). API hanya mengubah akun yang diverifikasi dari sesi, bukan ID dari request.
- Izin pengelola akun berasal dari `app_metadata.learning_admin` bersama `learning_access`, bukan metadata yang dapat diedit pengguna. Akses PIN lama tetap tersedia melalui opsi **Akses dengan PIN lama**; sesi PIN tidak memiliki password akun Supabase untuk diganti.
- Akses diperiksa di server melalui `auth.getUser()` dan flag `app_metadata.learning_access`. Metadata yang bisa diubah pengguna bukan sumber izin. Pengelolaan akun tidak membuka daftar pengguna Supabase lain yang tidak dikelola modul belajar.
- Cookie sesi HttpOnly; sesi disegarkan oleh pustaka resmi `@supabase/ssr` saat API memeriksa pengguna. Refresh token tidak disimpan di localStorage.
- Katalog, teks pelajaran, dan media memerlukan login. Anggota hanya melihat modul terbit. Pengelola dapat melihat draf. HTML publik tidak memuat isi katalog.
- Audio/video memakai kontrol browser, video `playsInline`, dan dukungan HTTP Range untuk iOS. PDF dibuka sebagai unduhan. Media tidak otomatis diputar.
- Progres disimpan per ID akun pada browser perangkat itu, dengan cadangan/pemulihan JSON. Progres belum disinkronkan antarperangkat lewat server. Logout tidak menghapus progres lokal akun.
- Ikon, manifest, dan petunjuk Tambahkan ke Layar Utama tersedia. Ini web mobile; bukan aplikasi App Store. Materi dan media memerlukan internet, tidak ada klaim media tersedia offline.
- Kuota aplikasi 1 GiB (1.073.741.824 byte), ditampilkan sebagai 1 GB. Maksimal 512 MiB per file. Unggahan tertunda dan penghapusan yang belum selesai tetap menghitung kuota. Kuota database dikunci dalam transaksi agar beberapa server tidak memesan kapasitas bersamaan melewati batas.
- Format unggahan: MP3, M4A, WAV, OGG, MP4, WebM, PDF. Kecocokan codec tetap bergantung pada browser; MP4 H.264/AAC dan MP3 paling sesuai untuk iPhone.

## Bahan client

Referensi visual/fungsi: `https://var-id.github.io/belajarbahasajepang/`. Referensi dibaca untuk memahami pola, bukan disalin sebagai kurikulum baru.

Arsip `Belajar Jepang.rar` dari Drive berhasil diambil (523.580.402 byte). File yang diimpor: 87 MP3, 25 MP4, 2 PDF, total **497.515.841 byte** (474,5 MiB). Gambar halaman buku tidak digandakan karena PDF sudah tersedia.

Data lokal berisi **25 modul draf**. Pembagian trek audio mengikuti array `BUKU.cd` dalam HTML lama client; video mengikuti nomor bab. PDF dibagikan melalui referensi media, sehingga tidak digandakan per bab. Isi pelajaran HTML lama tidak diterbitkan sebagai versi terbaru. HTML terbaru masih perlu diberikan client. Pada 21 Desember 2026, 114 media dan 25 draf ini sudah dipindahkan ke penyimpanan/database produksi privat.

Semua bahan asli, katalog lokal, dan media berada di `.local/`, tidak di `public/` dan tidak ikut Git/deployment. Tidak ada dummy catalog yang dimasukkan ke produksi.

Untuk mengulang impor lokal, dengan server pengembangan berhenti:

```sh
# Simpan arsip client yang telah diunduh ke .local/client-materials/Belajar Jepang.rar.
7z e ".local/client-materials/Belajar Jepang.rar" -o.local/client-materials/old-html "*.html" -r -y
7z x ".local/client-materials/Belajar Jepang.rar" -o.local/client-materials/extracted "-ir!*.mp3" "-ir!*.mp4" "-ir!*.pdf" -y
npm run learning:import
```

Importer hanya membaca HTML sebagai teks, tidak menjalankan skripnya. Impor bersifat idempoten dan tidak menimpa modul yang sudah diedit. Estimasi menit berasal dari durasi media jika `ffprobe` tersedia, selain itu memakai estimasi awal editor.

## Produksi

1. Jalankan migrasi tambahan `src/lib/supabase/learning-schema.sql` pada proyek Supabase setelah schema utama. Tidak ada seed data. Tabel dan RPC belajar hanya dapat diakses server dengan service-role key; anon/authenticated tidak diberi akses langsung.
2. Isi variabel server tanpa memasukkan nilai rahasia ke Git atau dokumentasi:

| Variabel | Kegunaan |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | URL proyek Supabase |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Kunci publik untuk login Auth |
| `SUPABASE_SERVICE_ROLE_KEY` | Database belajar dan administrasi akun, hanya server |
| `ADMIN_PIN` | Login pengelola melalui autentikasi admin yang sudah ada |
| `ADMIN_SESSION_SECRET` | Rahasia sesi admin yang sudah ada |
| `R2_ACCOUNT_ID` | Akun R2 |
| `R2_ACCESS_KEY_ID` / `R2_SECRET_ACCESS_KEY` | Kredensial R2, hanya server |
| `R2_LEARNING_BUCKET_NAME` | Wajib bucket privat khusus belajar; tidak memakai fallback bucket koleksi |
| `LEARNING_HOST` | Host subdomain belajar; default rancangan `belajar.wortelemes.com` |

3. Gunakan **bucket R2 privat**, tanpa akses publik `r2.dev` atau custom public domain untuk bucket belajar. Mengubah bucket media koleksi menjadi privat dapat merusak gambar koleksi; karena itu bucket belajar terpisah disarankan.
4. Atur CORS bucket untuk origin belajar yang benar, metode PUT/GET/HEAD, header Content-Type, dan expose ETag. Jangan gunakan origin wildcard untuk unggahan. Unggahan lewat URL bertanda tangan langsung ke R2, bukan lewat batas request body Vercel.
5. Tambahkan subdomain ke deployment Vercel, kemudian DNS sesuai instruksi Vercel. HTTPS harus aktif untuk cookie produksi. Membuat subdomain tidak memerlukan pendaftaran domain baru.
6. Buka admin dengan username `admin` dan password akun pengelola, buat akun anggota, lalu unggah media dan terbitkan modul yang sudah ditinjau. Password awal disampaikan secara lokal dan tidak disimpan dalam repository. Bahan lokal tidak otomatis dipindahkan ke R2/Supabase oleh deployment Git. Pemindahan 114 media dan 25 draf awal pada sesi 21 Desember sudah selesai; perubahan bahan lokal berikutnya tetap perlu dipindahkan tersendiri.
7. Uji login dua akun berbeda, penonaktifan akun, putar MP3/MP4 dan seek pada Safari iPhone, serta upload dari HP pada deployment sebenarnya. Per 21 Desember, migrasi, CORS, dua login individual, pencabutan akses, dan pengiriman media R2 sudah diverifikasi pada produksi. Pemeriksaan Safari iPhone fisik dan akun keluarga permanen tetap menjadi tindak lanjut.

Saat pengembangan tanpa service-role key, data belajar disimpan di `.local/learning`. Tidak ada fallback filesystem/localStorage untuk penyimpanan materi di produksi; konfigurasi yang kurang menghasilkan error eksplisit.

## Privasi dan hak penggunaan

Halaman belajar memiliki `noindex`, `nofollow`, dan `X-Robots-Tag`. Perlindungan utama adalah autentikasi server dan bucket privat, bukan nama subdomain atau pengindeksan. Permintaan media yang diizinkan menerima URL R2 sementara (berlaku sampai satu jam); file yang telah diunduh atau URL yang masih berlaku tidak dapat ditarik kembali secara instan.

Pembatasan akses bukan izin distribusi materi berbayar dan tidak menjamin bebas takedown. Client perlu memastikan materi digunakan sesuai lisensinya. Tidak ada DRM, fitur pengelakan takedown, atau klaim mencegah pengguna sah menyalin file.

## Pemeriksaan

`npm run dev` memakai Webpack untuk preview lokal. Pada lingkungan sesi ini, Next 16.4.5 dengan Turbopack dev berulang kali memuat ulang halaman sebelum login terhidrasi; pemeriksaan browser dengan Webpack berjalan normal. Build produksi tetap menggunakan perintah standar `next build`.

```sh
npm test
npm run test:learning
npm run lint
npm run build
```

`test:learning` menjalankan server localhost dengan kredensial pengujian sementara, menguji API, menghapus data pengujian melalui API, lalu menghentikan server. Flag `--keep-open` dapat diteruskan untuk pemeriksaan browser lokal. Kredensial pengujian tidak mengubah `.env.local` dan tidak dipakai pada produksi.

Status live dan hasil pemeriksaan terakhir ada di [DEPLOYMENT.md](DEPLOYMENT.md).

Lihat `UI_REVIEW.md` untuk pemeriksaan antarmuka. Laporan biaya dan catatan internal disimpan terpisah secara lokal; keduanya tidak dipublikasikan ke repository atau deployment.
