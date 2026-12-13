# DAIMAOU//AUDIO

IsmaHaa mengembangkan pemutar musik audiophile berbasis PWA untuk GitHub Pages.

## Aturan pengembangan

- Lanjutkan kode yang ada. Pertahankan fungsi yang sudah berjalan dan perubahan pengguna.
- Gunakan React, TypeScript strict, Vite, Web Audio API dan IndexedDB. Jaga audio, metadata dan sampul tetap lokal. Tanpa backend, unggahan musik atau API berbayar.
- Pertahankan tema hitam, ungu dan putih, sudut tajam, tampilan responsif dan animasi halus. Hormati preferensi pengurangan gerakan.
- Pisahkan logika penyimpanan, audio dan UI. Hindari duplikasi dan beri komentar pada algoritma kompleks.
- Jangan menjanjikan DAC bypass, bit-perfect playback atau pencegahan clipping mutlak.
- Jangan commit atau push tanpa persetujuan IsmaHaa.

## Struktur dan verifikasi

- src/main.tsx mendaftarkan service worker hanya pada build produksi. src/App.tsx mengatur antrean dan pemutar.
- src/library.ts menangani parsing dan transaksi. src/useLibrary.ts menghubungkan penyimpanan dengan React. Buat migrasi sebelum mengubah skema IndexedDB.
- src/audio/AudioEngine.ts dan src/components/Equalizer.tsx menangani DSP dan kontrol EQ.
- Pertahankan base relatif untuk subdirektori GitHub Pages. Perbarui versi cache public/sw.js saat aset produksi berubah. Pastikan semua aset yang diperlukan offline ikut tersimpan.
- Gunakan npm ci untuk instalasi bersih. Setelah perubahan jalankan npm run build lalu npm test. Tes memakai dist terbaru dan Edge headless melalui Playwright. BROWSER_CHANNEL dapat diisi chrome.
- Catat perubahan di CHANGELOG.md dan progres di ROADMAP.md. Laporkan hasil tes, peringatan dan batas verifikasi secara terpisah.
