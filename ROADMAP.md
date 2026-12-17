# Roadmap DAIMAOU//AUDIO

Status 13 Desember 2026 · IsmaHaa · v1.0.0-rc.3

1. **Foundation dan PWA** · Build produksi dan reload offline lulus di Edge lokal. Instalasi perangkat fisik dan pembaruan versi di GitHub Pages perlu diuji.
2. **Music Library** · Impor banyak file, penyimpanan IndexedDB, pencarian, playlist, metadata dan sampul tertanam tersedia. Berikutnya uji koleksi besar, batas kuota, format lintas browser dan pengurutan ulang playlist.
3. **Audio engine** · Web Audio, graphic EQ 10-band, empat preset dan preamp tersedia. Indikator sample peak, preset lokal, Media Session dan tes respons sinyal tersedia. Verifikasi lanjutan pada perangkat fisik masih diperlukan.
4. **Parametric EQ** · Tersedia hingga 20 filter, preset lokal, impor AutoEQ TXT, ekspor TXT/JSON, validasi Nyquist, grafik dan rekomendasi headroom. Pengujian perangkat fisik masih diperlukan.
5. **Analisis dan personalisasi** · Analyzer pre/post-DSP, waveform, meter stereo, profil IEM, perbandingan kurva, lirik offline dan informasi jalur audio tersedia. Migrasi IndexedDB serta tes regresi Edge lulus.
   - **Phase 5.5 · OBSIDIAN UI/UX Overhaul · v0.6.0** selesai diimplementasikan.
     - 5.5.1 · Token desain, navigasi dan sidebar yang bisa dilipat.
     - 5.5.2 · Enam halaman desktop, library grid/list dan kartu IEM.
     - 5.5.3 · Navigasi bawah, kontrol sentuh dan area aman.
     - 5.5.4 · Tampilan imersif, warna artwork lokal, lirik dan jalur sinyal.
     - 5.5.5 · Pemeriksaan keyboard, reduced motion, regresi audio dan tangkapan layar.
     - v0.6.1 · OBSIDIAN Refinement merapikan Audio Laboratory pada laptop, koleksi IEM, dialog editor dan Now Playing tanpa lirik.
6. **Optimasi dan rilis** · Kandidat v1.0.0-rc.3 menambahkan kategori Albums, Artists, Tracks dan Playlists serta antrean album dan shuffle. RC.2 menyediakan impor folder rekursif, progres, pembatalan aman dan deduplikasi berdasarkan isi. Pemisahan bundle, benchmark koleksi, audit aksesibilitas, validasi impor, cache offline, simulasi subpath, workflow Pages manual dan dokumentasi MIT. Lihat [checkpoint](PROGRESS.md) dan [matriks browser](RELEASE.md). Verifikasi perangkat fisik dan persetujuan pemilik masih diperlukan sebelum rilis final.

Tes saat ini memakai WAV sintetis dan Edge headless. Workstation OBSIDIAN menampilkan respons gabungan filter dan preamp. Grafik memakai getFrequencyResponse dan pratinjau 48 kHz sebelum playback. Kualitas keluaran perangkat belum diukur.

## v1.0.1 maintenance candidate

- Album and multi-album removal: implementation pending CI validation.
- Codec-aware playback diagnostics: implementation pending CI validation.
- ALAC fallback: pending decoder license, security, memory, offline and playback validation. Do not release as ALAC-compatible until verified.

## Feature freeze

RC.3 tetap menjadi versi aktif. Perbaikan kehilangan perubahan playlist lintas tab dan pengujian final dicatat di [PROGRESS.md](PROGRESS.md). [Draf catatan rilis](RELEASE_NOTES.md) menunggu persetujuan IsmaHaa. Belum ada inisialisasi Git, tag, rilis publik, atau deployment.
