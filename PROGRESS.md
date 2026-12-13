# DAIMAOU//AUDIO — v1.0.0-rc.3 · IsmaHaa · 13 Desember 2026

## Riwayat RC.1 - Pemulihan
Folder kerja tidak memiliki .git. git status dan git diff tidak tersedia. Inventaris berdasarkan berkas aktual dan perubahan dalam sesi. .baseline061/ menyimpan build asli v0.6.1 untuk uji upgrade dan benchmark lokal. Jangan publikasikan folder ini. MIT disetujui pemilik. Tidak ada persetujuan untuk v1.0.0 final, commit, push atau deployment.

## Checkpoint 6.1 dan 6.2
- 6.1 selesai. Lazy loading empat workspace dan parser read-only, ikon Lucide bernama, cache berisi seluruh chunk. Build sebelum perbaikan label akhir 273869 / 89147 byte gzip awal dan 600255 / 190825 total, dari 596080 / 185300. Periksa ulang ukuran build final.
- 6.2 selesai untuk benchmark lokal. Edge headless, 5 cold contexts, median FCP 148 → 120 ms. Impor WAV sintetis bertahap 100/400/500 ke koleksi 100/500/1000. Durasi batch ms 533/1721/2892 → 1266/1744/2799, pencarian ms 28/30/79 → 18/23/23. Heap JS setelah GC MB 5.51/8.30/11.67 → 5.30/5.59/5.85. DOM 25846 → 3110 node pada 1000. Koleksi menampilkan 100 per tahap, pencarian atas seluruh koleksi.
- 60 pergantian lalu loop 60 s analyzer terlihat dan 60 s tersembunyi. CDP TaskDuration renderer 3.645 s dan 0.298 s. Listener 250→250 dan 258→258. Heap MB 6.33→5.91 dan 5.85→5.94. Keduanya masih playing, 1 AudioContext dan 1 URL aktif. Bukan pengukuran baterai, memori native atau soak berjam-jam.
- Audit cleanup meliputi usePlayback, useMediaSession, Player, AudioEngine.close, useVisible, layanan analyzer, lirik dan SignalPath. Tidak ada perubahan DSP atau skema IndexedDB.

## Inventaris
Baru — .gitignore, .github/workflows/pages.yml, benchmark.mjs, release.fixture.mjs, release.test.mjs, LICENSE, THIRD_PARTY.md, PROGRESS.md, src/audio/builtins.ts, src/services/metadata.ts, src/utils/imports.ts.
Diubah — package.json, package-lock.json, index.html, vite.config.ts, public/{manifest.webmanifest,sw.js}, src/{App.tsx,library.ts,main.tsx,useLibrary.ts}, src/hooks/usePlayback.ts, src/layout/Shell.tsx, src/pages/{Library,NowPlaying,Overview}.tsx, src/components/{Analyzer,Equalizer,IEMManager,Lyrics,Parametric,Player,SignalPath}.tsx, src/services/iem.ts, src/utils/lyrics.ts, tests.mjs, obsidian.test.mjs, phase4.test.mjs, phase5.test.mjs.

## Riwayat verifikasi sebelum checkpoint akhir
6.3–6.6 dalam validasi. Chrome, Firefox dan Pixel emulasi lulus smoke subpath. WebKit Windows tanpa Web Audio dan gagal menulis File ke IndexedDB, fallback sesi ditambahkan. npm audit 0 advisori. CSP memblokir probe blob, kini probe di cache origin tes. Upgrade Edge v0.6.1 lulus setelah monitor aktivasi diletakkan di luar scope. axe menemukan nama kontrol, perbaikan terbaru perlu build ulang. Full suite sebelumnya lulus sebelum perbaikan label. Workflow manual belum dijalankan. 6.7 tersisa dokumentasi, uji akhir dan laporan.

## Checkpoint 6.3 — kompatibilitas
Smoke release.test.mjs server /DAIMAOU-AUDIO/ lulus Edge 159, Chrome 158, Firefox Playwright 162, emulasi Pixel 7 di Chrome. WebKit 27.2 Windows dan emulasi iPhone 13 parsial. Navigasi dan mode sesi bekerja, File gagal disimpan, AudioContext tidak tersedia, WAV MediaElement menghasilkan NotSupportedError pada 0 s. Safari dan perangkat fisik belum diuji.

## Checkpoint 6.4 — audit
axe-core WCAG 2.0/2.1 A/AA pada enam workspace dan dialog Add IEM tanpa pelanggaran terdeteksi setelah perbaikan label. Uji lirik sebagai teks literal, penolakan file WAV invalid dan kegagalan tulis quota simulasi lulus. Pemindaian src/public tidak menemukan kredensial atau unggahan. Belum ada screen reader manual.

## Checkpoint 6.5 — PWA
Manifest dan dimensi kedua ikon lulus. Chromium melaporkan in-incognito pada tes installability. Emulasi CDP tidak mengaktifkan standalone. standalone.test.mjs di Chrome headless --app dengan profil sementara berhasil mengaktifkan display-mode standalone tanpa overflow. Belum memasang aplikasi di OS. Upgrade v0.6.1 ke RC mempertahankan WAV dan preset Bass di Edge. Navigasi offline dan worklet lulus di Chromium.

## Checkpoint 6.6 — Pages
Workflow tersedia untuk verifikasi dan publish manual, default false. Subpath lokal lulus. Tidak ada remote untuk memverifikasi slug, base relatif. GitHub-hosted runner dan deployment belum diuji. Selanjutnya 6.7, validasi build dan tes akhir.

## Checkpoint 6.7 — dokumentasi
Baru CONTRIBUTING.md, SECURITY.md, RELEASE.md dan standalone.test.mjs. README.md, ROADMAP.md serta CHANGELOG.md diperbarui. LICENSE MIT milik IsmaHaa dan atribusi runtime ikut dalam dist. Galeri di screenshots/. Tahap berikutnya validasi final satu kali dengan source terbaru.

## Verifikasi build RC · 13 Desember 2026
- TypeScript strict dengan --noUnusedLocals --noUnusedParameters dan npm run build berhasil. Vite mengabaikan direktif use client dari Lucide dalam aplikasi client-only. Circular chunk pada build antara diperbaiki dengan menyatukan wrapper dan helper CommonJS parser. Tidak ada kenaikan ambang warning.
- JavaScript entry 273851 byte, gzip 89124 (-51,9% gzip). Jumlah 9 aset JS 600036 byte, gzip per file dijumlahkan 190597 (+5297 byte gzip). CSS 26680 byte, gzip 7020. Precache 15 aset 632684 byte mentah. Pengukuran JS di atas tidak termasuk peak-meter.js yang merupakan berkas publik terpisah pada kedua versi.
- Uji subpath terakhir Edge dan Chrome lulus termasuk upgrade Edge, 0 temuan axe pada skenario uji, quota simulasi, lirik literal, WAV invalid. npm audit akhir 0 kerentanan terlapor. Browser lain dan benchmark menggunakan build RC sebelum perapian label, pencarian dan pengelompokan helper terakhir. Sumber dan hardware pengguna tidak dipakai.
- Galeri screenshots/README.md dan 15 PNG diperbarui melalui npm test -- gallery. Tes migrasi Legacy masih mencari nama tombol lama yang kini mencakup metadata. Selector dikoreksi di phase5.test.mjs. Regresi lengkap dijalankan lagi tanpa regenerasi gambar.

## Checkpoint akhir — v1.0.0-rc.1 siap untuk ditinjau pemilik
- [x] npm test selesai dengan exit code 0 di Edge. Shell dan 6 halaman, keyboard dan reduced motion, 1366×768, portrait/landscape lebar 320/360/375/390/414/430/768/900, playlist, migrasi, persistensi, artwork, duplikat, WAV offline, IEM CRUD/JSON, LRC, signal path dan analyzer lulus.
- [x] Graphic EQ 301 titik, galat maksimum 0.000003796134 dB. PEQ 2407 titik, galat maksimum 0.000003283749 dB. Perubahan gain 135 blok dan perpindahan mode 293 blok, masing-masing 0 blok hening. Residual maksimum 0.000149 dan 0.00006725. Lulus clipping, bypass, headroom, AutoEQ round-trip, preset invalid, Nyquist 32 kHz, Media Session, satu jalur playback dan fallback tanpa AudioWorklet/Media Session.
- [x] Build, audit, uji subpath, manifest, galeri, izin MIT, dokumentasi dan workflow manual tersedia. Lihat RELEASE.md untuk matriks dan metode. Tidak ada migrasi baru atau perubahan DSP.
- [ ] Keterbatasan sebelum publikasi luas — verifikasi Safari/Android/iOS fisik, codec non-WAV, screen reader, pemasangan OS, penggunaan berjam-jam, dan Actions pada repo aktual. Tidak ada bukti penghematan baterai. Windows WebKit gagal memutar WAV. Tidak ada git history untuk diaudit.
- [ ] BERHENTI. Tunggu keputusan IsmaHaa. Jangan mengubah ke v1.0.0 final, commit, push atau deploy tanpa persetujuan. Jika dilanjutkan, cek file baru sejak checkpoint dan jalankan hanya pengujian yang relevan untuk perubahan baru sebelum validasi rilis berikutnya.

## Riwayat RC.2 — Folder Import Update · 13 Desember 2026 · IsmaHaa

Baseline RC.1, tanpa perubahan DSP, routing, dependency atau skema IndexedDB. Versi saat ini v1.0.0-rc.2. Riwayat dan angka sebelum bagian ini merujuk ke RC.1.

### Implementasi dan inventaris
- Baru — src/components/MusicImport.tsx, src/styles/import.css, src/services/importMusic.ts, src/utils/importProgress.ts, folder.test.mjs.
- Diubah — src/App.tsx, src/layout/Shell.tsx, src/library.ts, src/useLibrary.ts, src/utils/imports.ts, public/sw.js, package.json, package-lock.json.
- Tes dan fixture — tests.mjs, phase5.test.mjs, obsidian.test.mjs, release.fixture.mjs, release.test.mjs, benchmark.mjs. Pemilih file biasa dibedakan dari pemilih folder. WAV dengan nama berbeda yang mewakili rekaman berbeda kini punya sampel berbeda.
- Dokumentasi — README.md, ROADMAP.md, CHANGELOG.md, RELEASE.md dan PROGRESS.md.
- Header menggunakan dropdown. Folder dipilih dengan multiple dan webkitdirectory. Nama relatif hanya untuk progres. Pemrosesan lokal 2 file sekaligus, fingerprint SHA-256 per blok 2 MiB dan transaksi add-only maksimal 16 track. Tidak menulis ulang ID lama. Cancel menghentikan pekerjaan baru, transaksi yang berjalan dapat selesai.

### Hasil aktual
- TypeScript --noEmit --noUnusedLocals --noUnusedParameters dan production build sukses. Entry JS 278427 byte / 90721 gzip. Total 10 aset JS 607042 / 193489 gzip, di luar peak-meter.js. CSS 28,02 / 7,27 kB. Semua chunk tercantum dalam cache RC.2.
- npm run test:folder di Edge 159 offline, WAV mono 8 kHz 1 detik 16044 byte, tiap file memiliki sampel akhir berbeda. Satu run per ukuran dari pemilihan otomatis hingga dialog selesai, termasuk waktu UI Playwright. 100 track 893 ms, 500 track 2521 ms, 1000 track 3721 ms. Playback loop WAV lain tetap aktif, satu context, elemen sama, tanpa event pause/emptied/error. Pengukuran 1000 mencakup minimize, berpindah ke analyzer dan membuka progres lagi.
- Cancel pada folder 500 file menyisakan 16 tersimpan dan 484 belum tersimpan. Simulasi QuotaExceededError di penulisan ke-22 dari 40 menyisakan 16 tersimpan. Sesudah reload jumlah 1636 sesuai ekspektasi.
- Edge 159, Chrome 158 dan Playwright Firefox 162 di Windows lulus folder bertingkat, 6 file campuran (4 valid, 3 impor, 1 duplikat, 2 dilewati termasuk WAV terpotong), impor ulang, nama sama isi berbeda, folder tanpa audio, simulasi daftar kosong, reload, dialog 320×568, 568×320, 390×844, 768×1024, 1366×768 dan fallback multi-file. Firefox mengurutkan entri berbeda. Fixture diperbaiki agar salinan identik tidak bersaing dengan uji nama kembar.
- npm test exit 0. Regresi Phase 1–5.5 lulus. Galat maksimum Graphic 301 titik 0,000003796 dB, PEQ 2407 titik 0,000003284 dB. Perubahan gain 0/135 blok hening, pergantian mode 0/289. Tes subpath Edge, upgrade dari fixture .baseline061, worklet offline, aksesibilitas baseline dan kuota lulus.
- Batas — pemilih otomatis, bukan pengujian perangkat fisik. Pemilihan folder kosong dapat dibatalkan oleh browser tanpa change. Belum mengukur koleksi besar file asli, codec rusak di tengah stream, kuota disk nyata, Safari, WebKit atau folder picker ponsel. Pemeriksaan metadata tidak menjamin seluruh stream bisa didekode. Sidik jari membedakan isi biner termasuk tag.
- Uji akhir tambahan Edge lulus. Impor salinan berganti nama dari v0.6.1 melaporkan 0 impor dan 1 duplikat. Daftar kunci IndexedDB sebelum dan sesudah identik. Preset lama tetap dapat diterapkan.

### Status terakhir
RC.2 siap ditinjau. Berhenti dan tunggu IsmaHaa. Jangan commit, push, deploy atau menetapkan v1.0.0 final tanpa persetujuan. Jika disetujui nanti, prioritaskan pengujian folder dari perangkat fisik dan koleksi nyata. Tidak ada pekerjaan implementasi RC.2 yang masih berjalan.

## RC.3 — Library Organization Update · 13 Desember 2026 · IsmaHaa

Checkpoint aktif untuk v1.0.0-rc.3. Catatan RC.1 dan RC.2 di atas adalah riwayat. Tidak ada dependency baru, migrasi IndexedDB, pemindaian ulang berkas lama atau perubahan DSP. Category preference memakai daimaou.library.category. Data turunan memakai referensi track dan cover yang ada. Antrean album menyimpan urutan ID dalam memori.

### Inventaris RC.3
- Baru — src/utils/albumKey.ts, src/services/catalog.ts, src/components/Catalog.tsx, src/styles/catalog.css dan catalog.test.mjs.
- Aplikasi — src/library.ts, src/App.tsx, src/hooks/usePlayback.ts, src/pages/Library.tsx, src/pages/Overview.tsx (hanya hitungan album), src/layout/Shell.tsx, public/sw.js, package.json dan package-lock.json.
- Tes — release.fixture.mjs, release.test.mjs, tests.mjs, obsidian.test.mjs, phase5.test.mjs, folder.test.mjs, benchmark.mjs dan .github/workflows/pages.yml. Skenario lama memilih Tracks. Tes baru memulai sesi kosong dan memeriksa Albums sebagai default serta pilihan setelah reload. Perbaikan inisialisasi fixture hanya berlaku untuk halaman HTTP utama agar iframe audit tidak mengakses localStorage.
- Dokumentasi — README.md, ROADMAP.md, CHANGELOG.md, PROGRESS.md, RELEASE.md dan screenshots/README.md. Galeri diperbarui dengan pasangan desktop/mobile albums, artists, album-detail, artist-detail dan playlists serta screenshot workspace.

### Pengujian dan pengukuran
- TypeScript strict dan pemeriksaan unused lulus. Vite production build lulus. Aset JS awal 279301 byte / 91087 gzip dibanding 278427 / 90721 pada RC.2. Total 10 aset JS 615693 / 196619 gzip tanpa berkas publik worklet. Dua aset CSS 31249 / 8361 gzip. Seluruh chunk tercantum di cache.
- npm run test:catalog exit 0 di Edge headless offline. Impor 11 WAV bertag ID3 dari folder dan subfolder membentuk 6 album. Lulus pengurutan multidisc dan filename natural, artis berbeda untuk judul sama, kompilasi, Unknown Album, cover pertama, fallback, hapus dan pembaruan cover, detail artis, playlist, pencarian, sorting, filter format, Mixed, antrean, shuffle dan satu AudioContext. axe WCAG 2.0/2.1 A/AA pada lima tampilan katalog desktop dan mobile tanpa pelanggaran terdeteksi. Verifikasi lebar halaman detail dalam kedua orientasi.
- Benchmark katalog terakhir, satu sampel per ukuran dari klik Library sampai kartu pertama terlihat di Edge dengan cache offline. IndexedDB sintetis, 5 track per album. 100 track/20 album 376 ms, 500/100 album 410 ms, 1000/200 album 431 ms. Awalnya maksimum 100 kartu, Show more memuat sisanya. Ini mencakup waktu UI Playwright, bukan durasi parsing berkas.
- npm test -- gallery exit 0. Regression test Phase 1–5.5, termasuk migrasi, playlist, lirik, analyzer, PEQ, AutoEQ dan Media Session. Galat maksimum grafik Graphic 0,000003796 dB dan PEQ 0,000003284 dB. Nol blok hening dari 142 saat gain berubah dan 285 saat berpindah mode.
- npm run test:folder exit 0 di Edge, Chrome dan Firefox. Impor folder Edge 100/500/1000 WAV sintetis dalam 906/2521/4230 ms. Cancel dan kuota tersimpan benar setelah reload. Ini uji terpisah dari pengukuran katalog.
- npm run test:release subpath dan offline Edge/Chrome, Firefox online, Pixel emulasi Chrome, upgrade v0.6.1 dengan ID dan preset lama, kuota dan axe lulus. Chrome --app standalone terdeteksi tanpa overflow. WebKit Windows dan emulasi iPhone parsial seperti sebelumnya, WAV tidak berjalan, hanya sesi. Tidak ada Safari asli atau perangkat fisik yang diuji.
- npm run benchmark exit 0. FCP median RC.3 104 ms (5 konteks). Heap JS setelah GC pada Tracks dengan 100/500/1000 track 5,70/6,03/6,36 MB. Latensi pencarian 18/15/15 ms. Setelah 60 pergantian, playback tetap berjalan selama dua interval 60 detik dengan satu AudioContext dan satu URL aktif. Renderer task 2,897 s saat analyzer terlihat dan 0,291 s saat tersembunyi. Listener stabil masing-masing 399 dan 407. Pengukuran sintetis lokal, bukan daya baterai atau memori native.

### Status akhir RC.3
Siap ditinjau IsmaHaa. Keterbatasan utama adalah tag lama yang tidak lengkap, kemungkinan penggabungan atau pemisahan akibat metadata tidak konsisten, dan cakupan browser. Tidak ada pengujian GitHub Actions aktual atau deployment. Berhenti pada RC.3 dan tunggu persetujuan pemilik sebelum versi final, commit, push atau deployment.

## Final release preparation — feature freeze · 13 Desember 2026

**Versi tetap v1.0.0-rc.3.** IsmaHaa menyetujui tampilan RC.3 dan persiapan rilis. Belum ada persetujuan untuk inisialisasi Git, versi final, commit, push, tag, GitHub Release atau deployment. Tidak ada folder .git. Checkpoint ini menggantikan status pengujian sebelumnya untuk build freeze.

### Temuan dan perbaikan pemblokir
- Reproduksi dua tab di Edge menggunakan IndexedDB sementara. Tab pertama menambahkan B ke playlist berisi A. Tab kedua yang masih melihat hanya A menghapus A dari library. Implementasi lama menimpa semua playlist dari snapshot dan meninggalkan playlist kosong. Tes sebelum perbaikan gagal dengan hasil [] alih-alih [B].
- Penulisan playlist sekarang membaca keanggotaan terbaru dan menerapkan selisih dalam transaksi read/write yang sama. Penghapusan track membersihkan keanggotaan dan lirik secara atomik tanpa menimpa playlist lain. Penyimpanan impor tetap add-only. Tes dua tab lulus untuk penghapusan track serta pengeditan playlist bersamaan dan verifikasi setelah reload. Tampilan antar-tab belum disinkronkan secara langsung.
- Tidak ada perubahan desain, fitur, versi, dependency, algoritma DSP, routing, maupun skema IndexedDB. Tidak ada penghapusan data pengguna. Hash cache berubah otomatis bersama aset produksi.

### Validasi produksi
- TypeScript strict termasuk noUnusedLocals dan noUnusedParameters lulus. npm run build lulus, 2463 modul. Peringatan Lucide mengenai direktif use client yang diabaikan oleh Vite tetap ada. Tidak ada chunk di atas 500 kB.
- JavaScript awal 280008 byte, gzip 91361 byte dari target di bawah 100000. Total JS hasil bundling 616397 byte, gzip 196874 byte, terpisah dari worklet publik. CSS utama 28,02 kB / 7,27 kB gzip dan CSS Library 3,23 kB / 1,09 kB gzip. Precache 17 aset / 653614 byte. Semua chunk tercantum, LICENSE dan THIRD_PARTY sesuai salinan dist.
- npm test exit 0. Library, antrean dan kontrol playback, Media Session, mode fallback, playlist, metadata, lirik, IEM, preset, analyzer, offline, keyboard, reduced motion, desktop, tablet, portrait dan landscape lulus. Respons Graphic 301 titik maksimum 0,000003796134 dB, PEQ 2407 titik maksimum 0,000003283749 dB. Blok hening 0/379 saat perubahan gain dan 0/1148 saat transisi mode. Clipping, headroom, bypass, AutoEQ, Nyquist 32 kHz dan satu jalur playback lulus.
- test:persistence, test:catalog dan test:folder lulus. Katalog offline 100/500/1000 track muncul dalam 405/555/476 ms. Impor folder sintetis Edge 100/500/1000 track 929/7209/13908 ms saat suite lain berjalan bersamaan. Bukan perbandingan performa terkontrol. Uji batal dan kegagalan kuota menyisakan 1636 track sesuai ekspektasi. Chrome dan Firefox lulus skenario folder campuran.
- test:release lulus untuk Edge, Chrome, Firefox dan emulasi Pixel. Simulasi /DAIMAOU-AUDIO/, cache offline Chromium, upgrade build v0.6.1 dengan ID dan preset dipertahankan, duplikat, kuota dan uji teks lirik literal lulus. WebKit Windows dan emulasi iPhone hanya parsial, File tidak dapat disimpan dan WAV tidak berjalan. Mode standalone Chrome headless terdeteksi tanpa overflow. Pemeriksaan instalasi Edge melaporkan in-incognito. Instalasi OS belum diuji.
- test:formats menggunakan FLAC mono 44,1 kHz 16 bit, 100 frame verbatim. Metadata, waktu playback dan sinyal pasca-DSP terverifikasi di Edge 159, Chrome 158 dan Firefox Playwright 162. Fixture awal 32 frame tanpa panjang frame eksplisit terhenti di Firefox pada waktu nol meski durasi terbaca. Penyebab belum terisolasi. Jangan menggeneralisasi ke semua FLAC atau format lain.
- npm run benchmark lulus. FCP median 96 ms pada 5 konteks Edge baru. Heap setelah GC 5,70/6,03/6,36 MB untuk 100/500/1000 track. Sesudah 60 pergantian, dua interval 60 s berjalan dengan satu context dan satu URL aktif. Waktu tugas renderer 2,94 s terlihat dan 0,29 s tersembunyi. Listener 399→399 dan 407→410. Sampel kedua bertambah tiga, belum membuktikan kebocoran atau ketiadaannya. Tidak ada klaim efisiensi baterai atau pengujian berjam-jam.
- npm audit 0 advisori terlapor, npm ls tidak melaporkan dependency hilang. axe-core WCAG 2.0/2.1 A/AA tidak menemukan pelanggaran pada skenario workspace, dialog IEM dan katalog yang diuji. Pemeriksaan pola kredensial, path pribadi, panggilan jaringan dan inventaris sumber tidak menemukan musik pribadi, database, API key atau telemetry. Pemeriksaan lokal bukan audit forensik, tinjauan legal independen atau uji screen reader. Seluruh 88 tautan lokal Markdown yang diperiksa mengarah ke berkas yang ada.

### Inventaris freeze
- Diubah — src/library.ts, src/useLibrary.ts, src/services/importMusic.ts, package.json, .gitignore, .github/workflows/pages.yml, README.md, CONTRIBUTING.md, SECURITY.md, RELEASE.md, CHANGELOG.md, ROADMAP.md dan PROGRESS.md. Build dist dibuat ulang. Tes katalog meregenerasi screenshot sintetis album, artis, playlist dan detail desktop/mobile.
- Baru — persistence.test.mjs, formats.test.mjs, GUIDE.md, RELEASE_NOTES.md, .github/ISSUE_TEMPLATE/config.yml, bug_report.md dan feature_request.md. LICENSE MIT dan THIRD_PARTY.md diperiksa dan dipertahankan. Usulan deskripsi serta topics tersedia di RELEASE.md.
- .baseline061, dist, node_modules, data lokal dan tangkapan lama screenshots/mobile.png dikecualikan dari publikasi sumber. Galeri memakai data sintetis dan ilustrasi proyek. Tidak ada Git history atau remote yang dapat diperiksa. Workflow menambahkan kedua tes baru, publikasi manual nonaktif secara default dan dibatasi ke branch utama. Belum dijalankan di GitHub.
- Status akhir — siap untuk tinjauan pemilik secara lokal. Tunda klaim dukungan Safari asli, perangkat fisik, format lain, pembaca layar, dan instalasi OS. Verifikasi remote, izin Pages dan proteksi lingkungan setelah ada otorisasi terpisah. Berhenti pada RC.3. Jangan mengubah status publikasi tanpa persetujuan eksplisit IsmaHaa.

## 14 Desember 2026 - CI/CD hotfix (v1.0.0-rc.3)
- GitHub Actions ec55f2a, run 49137854123 lulus dan 49138348049 gagal pada npm test. Pages dilewati keduanya. Log lama hanya mengukur output. Pemicu spesifik di runner belum terkonfirmasi.
- Baseline Edge lokal 10/10 lulus. Memaksa loop 3 kali menghasilkan 2 blok output hening per percobaan. Memutus input 1 ms secara terkontrol 3 kali menghasilkan residual output 0.06883-0.16013 dengan 0 blok hening. Ini reproduksi pola kegagalan, bukan bukti penyebab tunggal pada CI.
- tests.mjs dan phase4.test.mjs memakai WAV 90 detik sesuai sample rate konteks, kecepatan normal sebelum play, tanpa loop, probe input/output serentak, konfirmasi blok pertama dan pengukuran hingga 120 ms sesudah aksi terakhir. Batas asli >20 blok, 0 hening dan residual <0.01 tetap berlaku. Percobaan awal diagnostik waktu mencatat dua selisih currentFrame saat pindah mode tanpa lonjakan sampel. Besar selisih awal tidak terekam. Kini selisih satu frame dilaporkan tersendiri, gap lebih besar menggagalkan tes. Tidak ada perubahan DSP atau routing aplikasi.
- Sepuluh pengujian terpisah setelah perbaikan (konteks browser baru, 12 klik per pengujian, tanpa retry) lulus. Blok 184-204, hening dan gap 0. Residual maksimum tiap run dibulatkan ke 7 desimal: 0.0001869, 0.0001598, 0.0001754, 0.0001763, 0.0001651, 0.0001594, 0.0001779, 0.0001623, 0.0001771, 0.0001788.
- Build TypeScript/Vite lulus (entry 91.36 kB gzip). Edge 159 npm test lulus (preset 185 blok / 0.0001564, mode 323 blok / 0.0000652, keduanya tanpa hening atau gap). formats, persistence, catalog, folder, release termasuk upgrade, axe dan subpath lulus. Chrome standalone.test.mjs lulus. Instalasi OS tidak diuji.
- .github/workflows/pages.yml memakai checkout dan setup-node v6. Node proyek tetap 22. Persetujuan Pages, default branch dan environment tidak berubah. CHANGELOG.md diperbarui. Langkah berikut setelah persetujuan pemilik untuk commit/push adalah verifikasi workflow dengan publish=false. Belum ada publikasi.
