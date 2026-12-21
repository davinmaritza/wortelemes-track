# Kontrak antarmuka — Wortelemes Belajar

**Pengguna dan pekerjaan:** anggota keluarga belajar bahasa Jepang dari HP; pengelola menambah materi dan memberi akses akun. Persyaratan mobile menjadi prioritas, bukan tampilan desktop sebagai dasar yang diperkecil.

**Objek pertama:** sebelum masuk, identitas ruang privat dan form email/password. Sesudah masuk, pelajaran yang bisa dilanjutkan dan daftar materi terbit. Admin melihat status draf/terbit, media, serta akun keluarga.

**Aksi utama:** masuk → buka satu pelajaran → baca/dengar/tonton → tandai dipelajari. Pengelola menyimpan draf sebelum menerbitkannya.

**Kepadatan dan hierarki:** satu kolom di HP, daftar pelajaran bernomor dengan kategori dan durasi, bukan grid kartu promosi. Kontrol admin berpindah menjadi satu kolom tanpa tabel desktop yang dipaksa bergeser horizontal. Huruf Jepang dan teks materi mempertahankan ukuran baca; input minimal 16 px untuk menghindari zoom otomatis iPhone.

**Pola rujukan:**

1. Referensi client `var-id.github.io/belajarbahasajepang`: navigasi bab, bahan bacaan, audio, dan progres dikelompokkan per pelajaran. Tidak menyalin dekorasi atau kurikulum sebagai materi client terbaru.
2. Safari/iOS HTML media controls: kontrol playback dan `playsInline` yang familiar, tanpa autoplay atau pemutar buatan yang menyembunyikan seek.
3. Pola form akun Apple Passwords: input dengan label nyata serta autocomplete yang sesuai untuk password manager dan paste; tidak menuntut hafalan ulang atau melarang paste.
4. Pola daftar bab ebook: daftar urut, kembali ke daftar, dan lanjut ke pelajaran berikutnya. Sidebar daftar bab hanya tampil bila ruang desktop memadai.

**Pilihan visual:** aksen oranye Wortelemes, latar terang, tipografi dari proyek yang sudah ada, teks Jepang memakai fallback sistem yang mendukungnya. Ornamen kana tidak mengambil ruang baca di HP. Tidak ada 3D, autoplay, glassmorphism dekoratif, atau statistik fiktif.

**Keadaan yang harus diperiksa:** loading sesi/katalog, login salah atau layanan belum siap, katalog kosong, pencarian tanpa hasil, draf, penyimpanan belum terhubung/penuh, upload berjalan/batal/gagal, konfirmasi penghapusan, perubahan belum disimpan, akun dinonaktifkan, serta progres tersimpan per akun/perangkat.

## Finish gate — 20 Desember 2026

**Antarmuka lokal: PASS.** **Peluncuran produksi: HOLD**, karena konfigurasi layanan produksi belum tersedia untuk verifikasi.

Status HOLD di atas adalah hasil 20 Desember. Pada **21 Desember 2026**, deployment produksi, migrasi, R2 privat/CORS, login dua akun, pencabutan akses, dan pengiriman media sudah diverifikasi. Lihat `DEPLOYMENT.md`. Pemeriksaan Safari iPhone fisik tetap belum dilakukan.

Bukti pemeriksaan menggunakan Chromium headless dengan viewport sentuh 390 × 844, skala 2, dan reduced motion. Lebar 320, 375, 390, 430, 844 (landscape), dan 1440 px diperiksa tanpa overflow horizontal pada login, katalog, dan pembaca pelajaran.

- Form login email/password tampil dan dapat dioperasikan; anggota tidak mendapat katalog di HTML publik.
- Admin menampilkan 25 modul client berstatus draf dan penggunaan 474,5 MiB untuk 114 media.
- Temuan awal: pemilih 114 media membuat form editor terlalu panjang di HP. Diperbaiki dengan pencarian, ringkasan file terpilih, dan area pilihan setinggi maksimal 20 rem. Pencarian `audio-01` menemukan satu file.
- Editor, perpindahan tab media/akun, keadaan layanan akun belum dikonfigurasi, dan katalog kosong diperiksa.
- Pembaca pelajaran diuji memakai satu fixture sementara yang kemudian dihapus. Metadata video client berhasil dimuat, progres tetap tersimpan setelah reload, dan konfirmasi perubahan editor yang belum disimpan bekerja.
- Tidak ada runtime error JavaScript pada alur browser akhir.
- Runtime hasil build produksi juga diperiksa pada localhost: login mobile 375 × 812 terhidrasi tanpa overflow/error JavaScript, katalog tanpa sesi ditolak 401, metadata/header noindex tersedia, root koleksi tetap tampil, dan rewrite host belajar berhasil dengan header Host yang sesuai. Ini bukan bukti deployment publik atau konfigurasi layanan produksi.
- Semua kontrol utama memiliki target sentuh sekurangnya 44 px, input 16 px, focus ring, dan label. Checkbox mendapat area label yang lebih besar. Tidak ada aksi yang hanya tersedia lewat hover/swipe.

Screenshot tersimpan lokal di `test-results/learning/`: `mobile-login.png`, `mobile-admin.png`, `mobile-editor.png`, `mobile-media.png`, `mobile-accounts.png`, `mobile-empty.png`, `mobile-reader.png`, dan `desktop-empty.png`. Screenshot pembaca berisi fixture pengujian, bukan kurikulum client baru. Folder bukti tidak ikut Git.

Pemeriksaan ini bukan pengujian perangkat Safari/iPhone fisik. Integrasi produksi telah diuji pada domain koleksi yang menggunakan HTTPS; DNS subdomain belajar dan pengujian Safari fisik tetap menjadi tindak lanjut. Tidak ada klaim sinkronisasi progres lintas perangkat atau perlindungan DRM.
