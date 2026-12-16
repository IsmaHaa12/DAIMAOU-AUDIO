# DAIMAOU//AUDIO — OBSIDIAN II

**A local-first music player for the web, developed by IsmaHaa.** Import a music folder, browse albums and artists, and tune playback with a 10-band graphic EQ or a parametric equalizer. DAIMAOU//AUDIO runs in the browser using the Web Audio API. There is no account, music upload or hosted audio service.

**Current build** · `v1.0.0` · [MIT license](LICENSE)

[Installation](#installation) · [User guide](GUIDE.md) · [Gallery](screenshots/README.md) · [Compatibility](#audio-formats-and-browsers) · [Release checks](RELEASE.md)

![OBSIDIAN overview with playback controls, DSP settings and a spectrum preview](screenshots/overview.png)

## Explore the player

| Workspace | What you can do |
| --- | --- |
| Music Library | Import individual files or a folder and its subfolders. Search tracks, albums, artists and playlists. Play an album in disc order or shuffle its queue. |
| Now Playing | Follow synchronized lyrics, adjust their timing, seek from a line and inspect the source and browser signal path. |
| Audio Laboratory | Adjust ten graphic bands or up to twenty parametric filters. Inspect their frequency response, set preamp gain and review compatible AutoEQ presets before applying them. |
| Live Analyzer | Compare pre-DSP and post-DSP signals with a spectrum, waveform, stereo RMS meters and peak hold. |
| IEM Profiles | Store earphone photos, specifications and notes locally. Compare imported measurements and link a saved parametric preset. |

### Screenshot gallery

| Albums | Audio Laboratory |
| --- | --- |
| [![Album browser](screenshots/albums.png)](screenshots/albums.png) | [![Equalizer and response graph](screenshots/lab-laptop.png)](screenshots/lab-laptop.png) |

[Now Playing on mobile](screenshots/player-mobile.png) · [Album detail on mobile](screenshots/album-detail-mobile.png) · [Full desktop and mobile gallery](screenshots/README.md)

Gallery screenshots use synthetic tracks and local artwork fixtures and may show the earlier OBSIDIAN interface.

## Installation

Web player: [DAIMAOU//AUDIO](https://daimaou-audio-ihaa.netlify.app/). For a local build, follow the steps below.

1. Install Node.js 22.13 or later in the 22 series, with npm.
2. From the project directory, build and serve the production app.

```sh
npm ci
npm run build
npm run preview
```

3. Open the local URL printed by Vite. Keep the server running during initial setup. Use the same browser profile, hostname and port when returning to your library.
4. Choose **Import music → Import files** or **Import folder**. If your browser has no directory picker, select multiple files. Start playback from a track or album.

### Install as a PWA

Use the production build on localhost or an HTTPS origin. Let the initial page finish loading online. Choose the browser's **Install app** option where available. On browsers that support it, **Add to Home Screen** may also be available. Installation is optional.

To check offline readiness, temporarily disconnect and reload the app. Reconnect if the first cache installation has not finished. Once an update is available, finish playback, close all tabs and app windows for this site, then reopen it online. A waiting worker will not force a reload during playback.

## Audio architecture

React and TypeScript manage the interface, Vite builds the static site, and IndexedDB stores the library. The global player owns one media element and one playback AudioContext. Navigating between workspaces preserves both. Local metadata parsing and library workspaces load on demand.

### DSP signal flow

```text
Local file → HTMLAudioElement → MediaElementAudioSourceNode
  → preamp → graphic OR parametric filters → mix → output gain
  → AudioContext destination → browser and operating system
```

The analyzer reads from the source or the processed output. A separate AudioWorklet monitors post-EQ sample peaks when supported. Neither monitor adds a playback output. The response graph uses actual filter responses and preamp gain. Before playback, it previews the settings at 48 kHz using an offline context.

EQ bypass leaves preamp gain active. The headroom recommendation uses sampled filter responses. It cannot guarantee protection against true peaks, and no automatic limiter is applied. The browser and operating system control resampling and hardware output. The player cannot verify the final DAC format.

See [the user guide](GUIDE.md) for EQ limits, supported Equalizer APO syntax, measurement examples and lyric timing.

## Audio formats and browsers

These results describe synthetic fixtures tested in headless browsers on Windows. File selection and metadata recognition alone do not establish playback support.

| Format | Playback evidence |
| --- | --- |
| PCM WAV | Tested in Edge 159, Chrome 158 and Playwright Firefox 162. The suite includes WAV files with embedded ID3 artwork and lyrics. |
| FLAC | A 44.1 kHz, 16-bit mono fixture with fixed-size verbatim frames played in all three browsers. A shorter fixture stalled in Firefox. Other FLAC encodings still need testing. |
| MP3, AAC/M4A, Ogg and other containers | Playback depends on the browser, OS and codec. No end-to-end playback claim is made for these formats. |

| Environment | Verification |
| --- | --- |
| Microsoft Edge 159 | Full regression, DSP accuracy, offline reload, folder import, storage upgrade and automated accessibility checks. |
| Google Chrome 158 | Playback, offline navigation, folder import and a temporary standalone app window. |
| Playwright Firefox 162 | Online playback, folder selection and storage checks. |
| Chrome with Pixel 7 settings | Emulated mobile layout and offline WAV playback. |
| Windows WebKit 27.2, including iPhone emulation | Partial. Web Audio was unavailable, File persistence failed and WAV playback did not start. |
| Safari, iOS Safari and Android Chrome on physical devices | Not verified. |

## Privacy and local storage

- Audio, tags, covers, lyrics, imported measurements and EQ settings stay on the device. There is no telemetry or external lookup for artwork or lyrics.
- IndexedDB stores local file copies, playlists, IEM profiles and lyrics. Named presets and the last library category use localStorage. The service worker caches application files.
- Storage belongs to the browser origin. A different port, browser profile or host has a separate library. Other apps on the same origin may share storage access. Use a dedicated origin for sensitive collections.
- Keep original files and export important presets and profiles. Clearing browser data or storage eviction can erase local copies. **Session only** means changes disappear on reload.
- Media Session can expose titles and artwork on the lock screen. See [Security and privacy](SECURITY.md) for import limits and reporting guidance.

## Known limitations

- Older imports may lack album credits or disc numbers. Inconsistent tags can split or merge releases. Duplicate detection compares file content, so different encodings and tag changes count as different files.
- Folder selection, fullscreen, system transport controls and peak monitoring depend on browser APIs. A metadata check cannot guarantee an entire stream will decode.
- Tabs do not refresh each other's views in real time. Reload to see edits from another tab. Avoid simultaneous edits to the same named preset or profile.
- Physical PWA installation, hardware controls, manual screen-reader behavior and long listening sessions remain unverified. See the [validation report](RELEASE.md).

## Development and testing

Use `npm run dev` for local development. Build before testing so the suites exercise the current production files. The default Windows test browser is installed Microsoft Edge. The standalone check defaults to Chrome.

```sh
npm run build
npm test
npm run test:persistence
npm run test:formats
npm run test:catalog
npm run test:folder
npm run test:release
node standalone.test.mjs
npm run benchmark
npm audit
```

The tests use isolated browser contexts and synthetic media. Catalog tests regenerate gallery images. [Release preparation](RELEASE.md) describes optional browser binaries, the legacy upgrade fixture, benchmarks and GitHub Pages verification.

## Contributing

Read [CONTRIBUTING.md](CONTRIBUTING.md), the [roadmap](ROADMAP.md) and the [changelog](CHANGELOG.md). Use the issue templates for bugs and proposals. Report security problems privately using [SECURITY.md](SECURITY.md).

## License

Developed by **IsmaHaa**. Distributed under the [MIT License](LICENSE). Dependency licenses and credits are listed in [THIRD_PARTY.md](THIRD_PARTY.md).
