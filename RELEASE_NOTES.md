# DAIMAOU//AUDIO v1.0.0 — OBSIDIAN II

**Release notes · 16 December 2026.** The OBSIDIAN II redesign passed CI #27 and was merged to main. The version-only release update requires its own verification before tagging.

Developed by IsmaHaa · MIT

## Listen offline

Import local music files or select a folder and its subfolders. The importer checks file content for duplicates and saves small batches. Cancelling an import preserves completed batches. After the initial app cache is ready, the player and its workspaces can run offline.

## Organize your collection

Browse tracks, albums, artists and playlists in the responsive OBSIDIAN II interface. Album cards use locally embedded artwork. Open an album to play in disc and track order, or shuffle a separate queue. Desktop and mobile controls share the same playback session.

## OBSIDIAN II interface

Music-first Home, quick picks, album and artist shelves, immersive Now Playing with Up Next, and floating mobile controls. Automated WCAG checks returned zero violations in CI #27; manual screen-reader testing remains outstanding.

## Adjust and inspect the sound

- Choose a 10-band graphic equalizer or up to 20 parametric filters with adjustable gain, frequency and Q.
- Preview compatible AutoEQ presets in Equalizer APO text format. Import and export settings locally. Unsupported lines are reported before application.
- Inspect the combined filter response and preamp gain, review a headroom estimate and monitor sample peaks where AudioWorklet is available.
- Compare pre-DSP and post-DSP signals in the real-time spectrum, waveform and stereo meters.
- Save IEM profiles, compare local measurements and link named parametric presets.

## Follow the music

Read embedded lyrics or import LRC and TXT files. Adjust synchronized timing and seek from a timestamped line. Signal Path separates available source metadata from browser processing and the operating system output path.

## Performance and reliability

Workspace code and metadata parsing load on demand. Large collections render incrementally. Analyzer rendering stops while hidden or paused. The freeze build fixes a cross-tab playlist issue that could discard changes during track deletion. Existing IndexedDB keys and playlist references are retained.

## Before updating

Back up original music and export important presets and device profiles. Finish playback and close all windows of the app before reopening online. Do not clear site data to update. Use the same origin to retain access to your library.

Codec support varies. The Windows WebKit test environment could not play WAV or persist File objects. Physical mobile devices have not been validated. The preamp estimate is advisory and the player does not apply an automatic limiter.

[Installation and compatibility](README.md) · [Gallery](screenshots/README.md) · [Detailed guide](GUIDE.md) · [Third-party notices](THIRD_PARTY.md)
