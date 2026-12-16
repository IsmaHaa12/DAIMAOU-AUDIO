# DAIMAOU//AUDIO — OBSIDIAN II Release Validation

v1.0.0 · IsmaHaa · 16 December 2026

## Owner review

Owner approved the OBSIDIAN II merge. [CI #27](https://github.com/IsmaHaa12/DAIMAOU-AUDIO/actions/runs/49789649600) passed all configured checks on ff5abc1, including zero observed frame gaps and zero axe violations. Earlier intermittent frame gaps remain unexplained. Version-only release changes require a fresh CI pass. Historical RC validation details below retain their original scope. See [release notes](RELEASE_NOTES.md).

**Proposed GitHub description**

Local-first audiophile music player with offline libraries, graphic and parametric EQ, AutoEQ import, live analysis and synced lyrics. Built with Web Audio and React.

**Proposed topics**

`music-player` `audiophile` `web-audio-api` `audio-dsp` `equalizer` `parametric-eq` `autoeq` `spectrum-analyzer` `iem` `lrc` `pwa` `offline-first` `local-first` `indexeddb` `react` `typescript` `vite`

## Architecture and signal flow

The React shell owns navigation. useLibrary handles local state and IndexedDB transactions. The database remains at version 2 with tracks, lists, iems and lyrics. Named EQ presets remain in localStorage. usePlayback owns a stable audio ref and engine. React.lazy loads Library, Now Playing, Audio Laboratory and IEM Profiles on demand. A small read-only entry defers music-metadata until import or legacy metadata recovery. Large collections initially render 100 rows. Search, sort and playback operate on the whole collection.

```text
File → blob URL → HTMLAudioElement → MediaElementAudioSourceNode
  → input gain (preamp) → graphic OR parametric biquads → mix
  → output gain → AudioContext.destination → browser and OS
```

Graph transitions use the existing crossfade. Analysis taps branch at the source or output and terminate in analysis nodes. The sample peak worklet has no audio output. Monitoring stops when the canvas is hidden or playback pauses. The EQ preview uses an offline context. Hardware format is unknown and the browser or OS may resample. No automatic limiter is inserted.

## RC.3 library organization

Library grouping is derived in memory and memoized by the tracks array. The album key uses trimmed, NFC-normalized, case-insensitive album and artist credits plus the MusicBrainz release ID when present. Tagged compilations without an album artist use Various Artists. Other albums fall back to the track artist. Missing album titles group by track artist under Unknown Album. If metadata is incomplete, indistinguishable releases may merge, and inconsistent release IDs may split one release. No online enrichment or read-through migration runs.

Natural album order uses disc (default 1), track (unnumbered last), numeric filename comparison and stable ID. Artwork references the first available cover in that order. Artist covers use the first album sorted by title, credit and ID. A missing image falls back to the local OBSIDIAN sleeve. A track may appear under multiple explicit artist credits. The album year is omitted for conflicting years.

Album playback stores a snapshot of ordered IDs in memory. Shuffle permutes a copy. Removed tracks are filtered out and new imports become available when the album is played again. Changing workspace does not create a media element or playback context. Category preference is stored under daimaou.library.category in localStorage. IndexedDB stays at version 2.

Run npm run test:catalog after building to exercise offline tagged WAV folder import, navigation, playback, shuffled queues, artwork updates, preferences and incremental rendering. The test also regenerates desktop and mobile gallery pairs. The 100/500/1000 record benchmark uses seeded IndexedDB metadata with five tracks per album. It measures from the Library click to a visible first card, including navigation, lazy loading and rendering. This is separate from WAV import throughput. See [the validation log](PROGRESS.md).

## RC.2 folder import

The header uses a multiple file input and a separate multiple directory input when webkitdirectory is exposed. The browser enumerates the selection before the app receives a list. webkitRelativePath supplies temporary progress labels. No absolute path, permission handle, or persistent directory index is collected. Browser enumeration itself cannot be cancelled by the app.

The importer loads on demand, processes two candidates at once and submits up to 16 tracks per IndexedDB transaction. IDs are audio-v1 followed by a colon and the hex SHA-256 of concatenated SHA-256 digests of successive 2 MiB blocks. This is a content identifier, not a standard whole-file checksum. For matching sizes, existing legacy files are read locally and indexed in memory without rewriting their IDs. This can slow the first import. Byte comparisons do not identify equivalent recordings across different encodings.

The importer reuses the metadata reader and checks for a sample rate or browser-readable media metadata. This is not a complete audio decode. A damaged stream may still fail during playback. Existing records are protected with add-only writes. Failed batches are retried in smaller groups for isolated failures. Quota exhaustion stops the job. Cancellation leaves pending records uncommitted and preserves completed transactions. The session-only fallback is volatile.

Run npm run test:folder after building. Edge 159 was tested with 100, 500 and 1,000 synthetic tracks during playback, cancellation, simulated quota exhaustion, reload and an offline subpath. Chrome 158 and Playwright Firefox 162 also exercised nested selection, duplicate detection, responsive layout and the simulated multi-file fallback. These were Windows headless runs using automated file selection. Physical mobile pickers, Safari and WebKit folder selection are unverified. See [measurements](PROGRESS.md).

## Compatibility

The following RC.3 regression results cover Windows headless playback. See the separate RC.2 folder results above. Each smoke test uses a local subpath, synthetic PCM WAV, workspace navigation, fullscreen toggle and a storage reload where supported. API presence does not establish working hardware controls. Only Edge ran the full DSP suite.

| Target | Result | Scope |
|---|---|---|
| Microsoft Edge 159 | Passed local smoke | WAV, Web Audio, worklet, storage, offline upgrade and preset |
| Chrome 158 | Passed local smoke | WAV, worklet, storage, offline navigation |
| Playwright Firefox 162 | Passed online smoke | WAV, worklet, storage, service worker control |
| Chrome with Pixel 7 settings | Passed emulation | Chromium offline navigation and WAV, no Android device |
| Playwright WebKit 27.2 on Windows | Partial | IndexedDB rejects File, session fallback active, Web Audio and Media Session absent, WAV reports NotSupportedError |
| WebKit with iPhone 13 settings | Partial | Same limits, fullscreen uses in-app layout |
| Safari, iOS Safari and physical Android Chrome | Pending | No physical devices or Apple OS tested |

Edge, Chrome and Firefox exposed Media Session and fullscreen. Browser capability queries indicated possible MP3, FLAC and MP4 support. WebKit did not advertise Ogg. The end-to-end fixtures cover PCM WAV and a 44.1 kHz mono FLAC with 100 verbatim frames. A preliminary shorter FLAC fixture stalled at time zero in Firefox. The longer fixture with explicit frame lengths passed there. The cause of the shorter fixture failure is unresolved. Test real codecs, background playback, hardware keys, iOS volume, installed PWA lifecycle, assistive technology and storage eviction before broad release.

## Reproducing validation

Use npm ci, npm run build and npm test. Run npm run test:persistence for concurrent playlist writes and npm run test:formats for FLAC metadata and a post-DSP signal check. Set BROWSERS to msedge,chrome,firefox for the format test. The suite runs local Vite preview with isolated Playwright contexts. npm run test:release serves dist at /DAIMAOU-AUDIO/. Set BROWSERS to msedge,chrome,firefox,webkit,Pixel,iPhone for extra targets with Chrome, Edge and the Playwright Firefox and WebKit binaries installed. WebKit fallback checks report partial support separately. Put the unmodified v0.6.1 dist contents in .baseline061/ for the optional upgrade test. The old and new builds are served at the same origin. Do not put a real user profile there.

Run node standalone.test.mjs for a temporary Chrome app window. This checks standalone display mode without registering a permanent OS app. npm run benchmark compares five fresh-context FCP samples per build and imports synthetic 10 s mono WAV files. SOAK_SECONDS controls each of two playback intervals. See [local measurements and checklist](PROGRESS.md). These tests are not a battery benchmark.

## GitHub Pages preparation

The relative base supports a project subpath without embedding an owner or host. The build generates a scoped, content-versioned cache including lazy chunks, manifest, icons and peak-meter.js. Installation waits for all required files. A new worker waits for old clients to close. Finish playback and close all tabs and standalone windows before reopening. No database deletion is required. During initial installation keep the network available until service worker activation.

The Pages workflow verifies pull requests and manual runs. For any future authorized release, confirm the actual remote and default branch, configure Pages to use Actions, and protect the github-pages environment with owner review. Manual publish defaults to false and requires the default branch. Only the verified dist artifact moves to the deployment job. No hosted run or deployment has been performed.
