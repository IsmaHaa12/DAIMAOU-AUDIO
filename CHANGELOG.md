# Changelog

## Unreleased — v1.0.1 maintenance candidate

- Add album deletion and multi-album selection with one IndexedDB transaction, including playlist memberships and saved lyrics. Original files remain untouched.
- Include codec details in playback failure messages when available. ALAC fallback decoder is not yet implemented.
- Extend catalog regression coverage for album removal and persistence. Validation pending.

## v1.0.0 — OBSIDIAN II

16 Desember 2026 · IsmaHaa

- Music-first Home with quick picks, album and artist shelves, immersive Now Playing, Up Next, and floating mobile navigation and transport.
- Improved accessibility using native button names; updated regression fixtures for navigation and file import.
- CI #27 passed all configured checks on commit ff5abc1, including zero measured frame gaps and zero automated axe violations. Earlier intermittent frame gaps remain unexplained.
- No redesign changes to DSP algorithms, IndexedDB schema or dependencies.

### Release preparation inherited from RC.3

- Hardened the real-playback EQ continuity checks with a sample-rate-matched, non-looping WAV, worklet acknowledgements, a measured settling interval and simultaneous source/output diagnostics. The original residual and silence limits still apply.
- Updated checkout and setup-node to v6. The application build still uses Node 22 and Pages still requires explicit publication from the default branch.
- Fixed a data-loss race when a stale tab removed a track or changed playlist membership. Updates now use the latest stored memberships in a single read/write transaction.
- Added two-tab persistence and synthetic FLAC playback tests, repository issue templates, a user guide and [draft release notes](RELEASE_NOTES.md). These checks were added during RC.3 preparation.

## v1.0.0-rc.3 — Library Organization Update

13 Desember 2026 · IsmaHaa

- Albums menjadi kategori awal. Pilihan terakhir, kategori Tracks, Artists dan Playlists, tampilan daftar dan grid, pencarian sesuai kategori, filter format dan pengurutan tersedia di Music Library.
- Menambahkan kartu album dan artis, detail dengan breadcrumb, cover lokal sesuai urutan disc dan track, Play album serta Shuffle album. Overview memakai kunci album yang sama untuk hitungan koleksi.
- Impor baru menyimpan tag opsional. ID lama dan referensi playlist tetap berlaku. Tidak ada migrasi IndexedDB, duplikasi berkas, perubahan DSP atau penambahan dependency.
- Menambahkan npm run test:catalog dan [galeri katalog](screenshots/README.md).

## v1.0.0-rc.2 — Folder Import Update

13 Desember 2026 · IsmaHaa

- Import music menawarkan Import files dan Import folder pada browser yang mendukung pemilihan direktori. Subfolder diproses lokal.
- Progres, ringkasan, Minimize, dan Cancel import tersedia. Dua file diproses sekaligus dengan transaksi hingga 16 track. Pembatalan dan kegagalan kuota mempertahankan transaksi yang berhasil.
- Identitas berbasis isi membedakan rekaman bernama sama. ID lama, playlist, lirik, skema IndexedDB, dan DSP dipertahankan.
- Menambahkan npm run test:folder dengan fixture sintetis sementara. Lihat [hasil pengujian](PROGRESS.md).

## v1.0.0-rc.1 — OBSIDIAN Release Candidate

13 Desember 2026 · IsmaHaa

- Memuat workspace dan parser metadata sesuai kebutuhan. Service worker menyimpan seluruh modul produksi dan menunggu aplikasi lama ditutup sebelum aktivasi.
- Library menampilkan 100 track per tahap. Pencarian, pengurutan dan antrean tetap mencakup seluruh koleksi. Skema IndexedDB dan algoritma DSP dipertahankan.
- Memvalidasi berkas lokal, membatasi alokasi parser, menambahkan CSP dan memperbaiki nama kontrol untuk aksesibilitas. Mode sesi tersedia saat browser gagal menyimpan File.
- Menambahkan benchmark, pengujian upgrade, subpath, dialog, kuota, aksesibilitas dan standalone. Menyiapkan workflow GitHub Pages manual, panduan kontribusi, keamanan, atribusi dan lisensi MIT.
- Dukungan WebKit Windows terbatas. Lihat [catatan kandidat](RELEASE.md). Belum dipublikasikan.

## v0.6.1 — OBSIDIAN Refinement

13 Desember 2026

- Grafik, preamp, preset bawaan dan sepuluh fader Graphic EQ muat di viewport 1366 × 768 saat My presets tertutup.
- IEM Profiles membuka koleksi terlebih dahulu. Add IEM dan kartu perangkat membuka dialog. Duplikasi menghasilkan draf hingga Save IEM dipilih.
- Now Playing memperbesar spektrum saat lirik tidak tersedia. Signal path memisahkan sumber dan browser, menggabungkan nama format yang sama serta memakai kHz dan kbps.
- Tooltip kontrol playback dan filter, fokus keyboard dan pengujian batas panel laptop serta dialog ponsel diperbarui. DSP, routing dan skema IndexedDB tetap sama.

## v0.6.0 — OBSIDIAN UI/UX Overhaul

13 Desember 2026

- Menata enam halaman dengan sidebar desktop yang dapat dilipat, navigasi bawah mobile, transport global dan tampilan imersif.
- Menambahkan ringkasan Overview, ilustrasi sampul orisinal, warna ambient lokal, pintasan lirik dan jalur sinyal, serta preview spektrum yang berhenti saat dijeda.
- Memperbesar grafik, menempatkan preamp dan peak di atas grafik, serta memisahkan Live Analyzer dan IEM Profiles dari Audio Laboratory.
- Menambahkan kartu IEM, pemilihan profil aktif per sesi, grid/list library, format dan durasi bila tersedia, filter, urutan tampilan serta menu tindakan.
- Memisahkan kontrol playback dari komponen halaman. Algoritma DSP dan skema IndexedDB versi 2 dipertahankan. Tidak ada dependency tambahan.
- Edge headless lulus tes shell, keyboard, reduced motion, layout, migrasi data, offline, serta regresi Phase 1–5. Pengujian perangkat fisik dan audit pembaca layar masih diperlukan.

### Berkas baru

- src/layout/Shell.tsx
- src/pages/Overview.tsx, src/pages/Library.tsx, src/pages/NowPlaying.tsx
- src/hooks/usePlayback.ts, src/hooks/useImmersive.ts
- src/components/Artwork.tsx
- src/styles/shell.css, src/styles/workspaces.css, src/styles/lab.css, src/styles/features.css, src/styles/mobile.css, src/styles/playing.css
- obsidian.test.mjs dan [galeri screenshot](screenshots/README.md)

### Berkas diperbarui

- package.json, package-lock.json, index.html, public/manifest.webmanifest, public/sw.js
- src/main.tsx, src/App.tsx, src/style.css, src/library.ts, src/types.ts
- src/components/Analyzer.tsx, src/components/Equalizer.tsx, src/components/IEMManager.tsx, src/components/Player.tsx, src/components/Section.tsx
- tests.mjs, phase5.test.mjs, README.md, ROADMAP.md, CHANGELOG.md

## v0.5.0 — Audiophile Experience Update

13 Desember 2026

- Menambahkan Live analyzer di Audio Laboratory. Spektrum logaritmik, waveform, RMS stereo, peak hold, FFT size, smoothing dan titik pre/post-DSP menggunakan engine yang sama. Render berhenti saat panel tidak terlihat.
- Menambahkan profil IEM, foto lokal, editor, duplikasi, perbandingan pengukuran CSV/TXT, penyelarasan opsional 1 kHz, tautan nama preset PEQ dan transfer JSON.
- Menambahkan Lyrics di Now Playing dengan lirik tertanam, impor LRC/TXT, offset, auto-scroll, sorotan aktif dan pencarian posisi lewat baris lirik.
- Menambahkan Signal path dan memperbaiki pelaporan bypass Graphic EQ. Informasi sumber dipisahkan dari konteks dan keluaran browser.
- Migrasi IndexedDB dari versi 1 ke 2 menambah penyimpanan iems dan lyrics. Versi cache PWA diperbarui tanpa penambahan dependency.
- Tes Edge headless offline memakai WAV stereo 48 kHz, 16 bit, 1536 kbps pada konteks 44,1 kHz. FFT 8192 membaca 748 dan 1502 Hz untuk nada 750 dan 1500 Hz. Tes migrasi, persistensi, profil, lirik, tata letak dan regresi Phase 1–4 lulus. Perangkat fisik belum diuji.

### Berkas baru

- phase5.test.mjs dan src/types.ts
- src/components/Analyzer.tsx, IEMManager.tsx, Lyrics.tsx, Measurements.tsx, Section.tsx, SignalPath.tsx
- src/hooks/useSource.ts dan useVisible.ts
- src/services/analyzer.ts dan iem.ts
- src/storage/experience.ts
- src/utils/download.ts, lyrics.ts dan measurement.ts

### Berkas diperbarui

- package.json, package-lock.json dan public/sw.js
- src/App.tsx, src/library.ts, src/useLibrary.ts dan src/style.css
- src/audio/AudioEngine.ts, src/components/DspControls.tsx, Equalizer.tsx dan Parametric.tsx
- tests.mjs dan phase4.test.mjs
- README.md, ROADMAP.md dan CHANGELOG.md

## v0.4.0 — Advanced DSP Update

13 Desember 2026

- Menambahkan mode Graphic EQ dan Parametric EQ yang saling eksklusif pada satu sumber audio. Peralihan konfigurasi menggunakan crossfade 35 ms.
- Menambahkan editor hingga 20 filter PK, Low Shelf dan High Shelf dengan Q, bypass, reset, validasi Nyquist dan preset lokal terpisah.
- Menambahkan pratinjau impor Equalizer APO TXT, pelaporan kesalahan per baris serta ekspor dan impor ulang TXT dan JSON.
- Menampilkan respons tiap filter dan respons gabungan termasuk preamp. Rekomendasi headroom hanya diterapkan atas tindakan pengguna. Deteksi clipping tetap aktif.
- Memperluas tes untuk transfer function independen, kontinuitas perpindahan mode, round-trip, input invalid, batas Nyquist, bypass, clipping dan tampilan mobile.

## v0.3.0 — DSP Core Update

13 Desember 2026

- Mempertahankan satu jalur keluaran Web Audio dan memperbarui gain pada node yang sama. Permintaan play yang sudah dibatalkan tidak melanjutkan playback saat resume selesai.
- Menambah indikator sample peak setelah EQ melalui AudioWorklet dengan ambang 0 dBFS dan penanda CLIP selama sekitar 1,5 detik. Modul ikut disimpan untuk penggunaan offline.
- Menambah My presets untuk menyimpan, menerapkan, menimpa dan menghapus konfigurasi 10 band beserta preamp di localStorage.
- Menghubungkan metadata, artwork, status, posisi, transport dan seek ke Media Session jika tersedia.
- Memperluas regresi Edge dengan pengukuran sinus, verifikasi grafik 301 titik, uji kontinuitas sampel, clipping, preset, kontrol sistem dan ketersediaan API.

## v0.2.1 — Mobile Responsive Hotfix

13 Desember 2026

- Memisahkan artwork utama dari thumbnail 44 px di ponsel dan 48 px di desktop.
- Mengintegrasikan kontrol, seekbar, dan volume di Now Playing mobile. Mini player tersedia di Library dan Audio Lab.
- Memisahkan area gulir dari navigasi dan mini player. Menambahkan safe area, tinggi viewport dinamis dengan fallback, dan akses gulir ke preamp.
- Membagi EQ menjadi dua baris pada layar hingga 500 px. Menambahkan thumbnail, artis, dan menu tindakan ringkas serta merapikan input library.
- Menguji navigasi saat WAV diputar di Edge headless dalam dua orientasi pada enam ukuran ponsel, tablet dan desktop. Perangkat fisik dengan notch belum diuji.

## 0.2.0 · 2026-12-13

- Workstation dengan sidebar, tabel library, kontrol pemutar kustom dan navigasi mobile.
- EQ vertikal dengan grafik respons logaritmik gabungan filter dan preamp.
- Pengujian Edge untuk seek, mute, slider keyboard, grafik dan overflow pada enam lebar viewport.

## Perubahan library sebelum v0.2 · 2026-12-13

- Menghubungkan modul metadata dan IndexedDB ke pemutar. Menambahkan pencarian, deteksi duplikat, tampilan sampul, pembuatan dan penghapusan playlist serta pengelolaan isinya.
- Mempertahankan mode sesi jika penyimpanan gagal dibuka. Penghapusan lagu dan pembaruan playlist disimpan dalam satu transaksi.
- Memperbaiki pemuatan aset offline ketika header Vary berbeda antara precache dan permintaan modul browser.
- Menambahkan tests.mjs untuk build produksi, EQ, reload offline, playback WAV, library, playlist, metadata, sampul dan lebar layar 360 piksel.

## 0.1.0 · Kondisi awal yang diperiksa

- React, TypeScript, Vite, manifest dan service worker, impor musik per sesi, kontrol pemutaran, Web Audio, graphic EQ 10-band dan preamp.
- Modul library sudah ada tetapi belum digunakan UI. Skrip npm test merujuk file yang belum tersedia.
