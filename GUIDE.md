# DAIMAOU//AUDIO user guide

[Project overview](README.md) | [Validation and limitations](RELEASE.md)

## Music Library

- **Albums** groups tracks by title and album artist. Select a cover for details, then choose Play album or Shuffle album. Previous, Next and automatic advancement follow that queue. Browsing an artist or returning to the library does not reorder it.
- **Albums** also supports Delete album from album details and Select albums for bulk removal. Confirm the track count before deleting. Removal affects browser library copies, playlist references and saved lyrics, not original files.
- **Artists** includes credited performers and explicit album artists. Select an artist to see their records and related tracks. An album opened here includes the full release, even when this artist appears on only one track. Back returns to the artist.
- **Tracks** retains list and grid views, playlist selection, metadata search, sorting and the three-dot action menu. Select a track here to resume playback from the selected collection.
- **Playlists** lets you find a playlist by name, create one or open it in Tracks. Use the collection selector in Tracks to return to All tracks.

The browser remembers the last category locally when site storage is available. Search applies to the active category. Format filtering shows albums or artists with a matching track and does not truncate the album queue. Mixed indicates multiple known formats. Duration is totaled only if every track has a known positive duration.

New imports keep available album artist, performer, compilation, release ID, disc, track and year tags. Existing records are shown using previously stored fields. Older imports may not have enough information to reconstruct compilation credits or numbered order. This update does not scan files again, rewrite audio or replace records.

## Importing a music folder

Choose **Import music > Import folder** and select the top-level folder once. The browser supplies files from the folder and its descendants. If the option is unavailable, choose **Import files** and select multiple files. This is a one-time local import. The app does not request ongoing directory access or watch for changes.

The progress panel shows the folder, current relative paths, counts and percentage. Valid audio includes duplicates. Imported counts completed batches. Remaining includes work left uncommitted on cancellation or storage failure. Minimize the panel to keep listening or switch workspaces, then use the percentage button to reopen it. Cancel import stops new work. A transaction already in progress can finish. If storage fills up, free space without clearing this site's data and select the same folder again.

A browser may return no event for an empty folder. No files are added in that case. If the browser supplies no relative paths the panel uses a generic folder label. Use HTTPS or localhost for local content hashing. Keep original audio files as backups.

## OBSIDIAN workspace

The desktop sidebar groups Overview, Now Playing and Music Library under Workspace. Audio Engine contains Audio Laboratory, Live Analyzer and IEM Profiles. Collapse the sidebar to keep only icons. On phones the six destinations use the bottom navigation. The global transport stays mounted outside the scrolling content. On mobile Now Playing the integrated transport replaces the mini player.

- Overview shows the selected track, a live spectrum, the current DSP settings and collection counts. The preset label matches the current parameters against local and built-in presets. Custom appears when no preset matches.
- Now Playing uses a local artwork tint or an original illustrated fallback. Without lyrics, the live spectrum occupies the space below the import controls. Signal path separates source metadata from browser processing, shows sample rates in kHz and bitrate in kbps, and combines matching container and codec labels. The desktop player bar includes shortcuts to both. Fullscreen requests browser fullscreen and falls back to a focused in-app view. Use Escape or Exit fullscreen to return.
- Music Library supports list and grid views, format filtering, search and sorting. Display order is independent of the playback queue. Duration and format are shown where known. Earlier imports may lack stored duration. Open the three-dot menu or right-click a track to add it to a playlist, remove it from a playlist or delete it from the library. Library deletion asks for confirmation.
- Audio Laboratory places the preamp and peak display above the response graph. On compact laptop displays the Graphic EQ presets and collapsed My presets share a row. Expand My presets or scroll for longer controls. Graphic and parametric editors retain their settings when navigating.
- Live Analyzer displays the selected visualization on its own page. Monitoring stops when hidden or paused. The app clears the canvas on pause.
- IEM Profiles presents saved devices as selectable cards. Set active identifies the current listening setup for this session. Apply linked PEQ changes the EQ explicitly. Device specifications come from saved fields only.

Tab moves between controls, Enter and Space activate buttons, arrow keys adjust sliders, and Escape dismisses the track menu. Reduced-motion preferences disable page transitions. The IndexedDB schema remains at version 2.

See [desktop and mobile captures](screenshots/README.md). Run npm test for the full regression suite. After building, npm test -- shell runs the UI checks and regenerates the screenshot fixtures in screenshots/. Test data lives in temporary browser contexts.

Use the header dropdown to import music. Create a playlist, use Add to playlist in the track menu under All tracks, then select the playlist to play it in insertion order. Search filters the display. Selecting a track from Tracks follows that collection.

IndexedDB stores local copies per browser origin. Clearing site data or browser eviction can erase them. Keep originals. Session mode applies when storage cannot be opened or the browser rejects File persistence with UnknownError. Byte-identical copies are skipped, even after renaming. Different tags, encodings or audio bytes count as different recordings. Existing track IDs stay intact. Missing tags fall back to filenames. Embedded JPEG, PNG and WebP covers are supported.

The graph combines filter magnitudes and preamp in dB on a logarithmic frequency axis. Before playback it previews the same filters at 48 kHz. On mobile, open Now Playing for volume controls. Preset preamp reduction is a heuristic. Output uses the system audio path.

## Audio Laboratory

Graphic EQ uses a single media source, a preamp from −24 to 0 dB and ten peaking filters at Q 1.4. Each band accepts −12 to +12 dB. EQ OFF flattens the filters while keeping the preamp active. Flat resets the gains and preamp. Parameter changes use a 20 ms time constant on the existing audio nodes.

Open My presets to save the current ten gains and preamp under a name. Select a saved name to apply it. Saving under the same name asks for overwrite confirmation. Delete removes a saved preset after confirmation. The EQ switch stays independent. Saved presets use localStorage for this origin. Reload starts with Flat and retains saved names.

Peak monitors the largest absolute sample across channels after the last filter. CLIP stays visible for about 1.5 seconds after a sample reaches or exceeds 0 dBFS. Lower the preamp if it lights up. The meter is a warning only. It does not limit output, measure inter-sample peaks or detect clipping elsewhere in the system. Monitoring starts once the AudioWorklet loads. If unavailable, playback continues without a meter.

Media Session exposes local metadata, artwork and transport actions to supported system controls. The OS may display this information on the lock screen. Browser and device support varies.

## Parametric EQ and AutoEQ

Select Graphic EQ or Parametric EQ in Audio Laboratory. Each mode retains its own settings during the session. The master EQ switch bypasses the filters and keeps the active preamp. Use Add filter for up to 20 rows. Edit a field and press Enter or leave it to commit. The row switch, reset and delete controls affect one filter. Reset all clears the parametric bank and its preamp.

Frequency accepts 20–20000 Hz strictly below the context Nyquist frequency. Gain accepts ±24 dB and Q accepts 0.1–20. A profile invalid at the actual device rate is bypassed with a warning. Native peaking nodes and Q-aware IIR shelf nodes feed one output and the existing peak monitor. A short complementary crossfade replaces the filter chain during structural edits. Preamp-only changes reuse the chain with a 20 ms smoothing time constant.

Import a local Equalizer APO parametric TXT or a DAIMAOU JSON file up to 128 KiB. Review the preview and select Apply import, then save under My presets to retain a named copy. No database download is required. The two modes use separate localStorage keys. TXT exports preserve filter settings and switches using equivalent Q values. Comments, original numbering and slope notation are not retained. JSON contains preamp and bands. Neither format stores the global bypass switch.

Example TXT

```text
Preamp: -6.5 dB
Filter 1: ON PK Fc 800 Hz Gain -3 dB Q 1.4
Filter 2: ON LSC Fc 105 Hz Gain 5 dB Q 0.71
Filter 3: OFF HS 12 dB Fc 8000 Hz Gain -2 dB
```

PK requires Q. LSC and HSC use center frequencies. LS and HS with explicit Q or slope use the APO corner adjustment. Adjusted centers below 1 Hz or at or above Nyquist are rejected. Shelf slopes support positive values through 12 dB/octave. Omitted shelf Q and slope use the APO default centered shelf with S = 0.9. Unsupported instructions and invalid TXT lines block application and show their line number. Preamp defaults to 0 dB. The supported PEQ preamp range is −600 to +24 dB, with the slider normally starting at −24 dB. Larger cuts are available through import or the recommendation.

References for shelf behavior include the [Equalizer APO configuration reference](https://sourceforge.net/p/equalizerapo/wiki/Configuration%20reference/), [filter parsing](https://github.com/mirror/equalizerapo/blob/master/filters/BiQuadFilterFactory.cpp) and [corner conversion](https://github.com/mirror/equalizerapo/blob/master/filters/BiQuadFilter.cpp).

The violet curve includes preamp. Other colors correspond to individual filters. During a crossfade the graph shows the incoming chain. Apply Recommended Preamp uses the maximum sampled combined filter gain before preamp, with attenuation rounded up to 0.1 dB. It samples the log grid, filter centers and additional frequencies from DC to Nyquist. Narrow peaks may fall between samples. This estimate cannot guarantee true-peak safety. There is no automatic limiter.

## Analyzer, devices and lyrics

Open Live Analyzer or IEM Profiles from navigation. Lyrics and Signal path are in Now Playing. These features work offline once the production shell and local files are available.

### Live analyzer

Start playback and open Live Analyzer. Choose Spectrum, Waveform or Stereo. Violet represents the left channel and green the right. A channel splitter reads the first two channels independently. Mono sources may leave the second channel silent. Pre-DSP taps browser-decoded audio before the app preamp. Post-DSP taps the engine output before the destination. Neither includes downstream device processing.

Spectrum uses a logarithmic axis from 20 Hz to the smaller of 20 kHz and Nyquist. Choose FFT sizes from 1024 to 16384 and frequency smoothing from 0 to 0.95. The peak frequency is the strongest visible bin. Resolution is the context rate divided by the FFT size. The waveform shows the current sample window. RMS and sample peak hold are reported in dBFS per channel. Hold lasts about 1.5 seconds. These are snapshots and can miss transients between frames. The dedicated clipping worklet continues separately.

The canvas uses requestAnimationFrame capped at 30 fps. Analysis taps disconnect on pause, when the canvas is outside the viewport, when the document is hidden, and on page changes. No extra playback context or speaker route is created.

### IEM profiles

Select a device card to edit it, or choose Add IEM to create one. In the dialog, enter a name and optional brand, driver configuration, impedance in ohms, sensitivity with its reference unit, and notes. PNG, JPEG and WebP photos up to 3 MiB are embedded locally. Save IEM commits changes. Save before switching profiles or closing the editor. Duplicate IEM opens a separate draft. Choose Save IEM to keep it. Escape discards unsaved edits. Delete IEM requires confirmation.

Import measurement accepts a two-column CSV or TXT up to 4 MiB and 50,000 rows. Use positive frequency in Hz and level in dB. A frequency header can declare kHz. Commas, semicolons, tabs and spaces are supported, including decimal commas in semicolon-separated rows. Lines beginning with # or * are comments. The importer checks numeric values, orders frequencies and averages duplicates in dB. At least two different frequencies are required. Invalid data leaves the existing curve intact.

Example measurement

```csv
Frequency (Hz),SPL
20,94
1000,91
20000,80
```

Select saved curves under Compare. Align at 1 kHz subtracts the interpolated reference level for display without changing stored data. Profiles without coverage at 1 kHz are flagged. Measurements are supplied by the user and do not automatically change the EQ.

Save a named Parametric EQ preset first. Select it under Link PEQ preset and save the IEM. Apply linked PEQ explicitly activates that preset and turns EQ on. A link resolves the current local preset by name. Renaming or deleting the preset can leave a missing link. Export IEM JSON includes the profile, photo, measurement and preset name. Export the PEQ separately when moving between browsers. Import Profile accepts the app's exported format up to 10 MiB and creates a new record.

### Lyrics

Import UTF-8 LRC or TXT up to 1 MiB. Imported lyrics override embedded lyrics. Restore embedded removes that local override. Timestamped lines support minutes, seconds and optional fractional seconds, multiple timestamps per line and an offset tag. Plain text stays readable without timing. Millisecond-based synchronized metadata is preferred when available. MPEG frame indices are not interpreted as milliseconds.

The player uses the audio element's currentTime for highlighting, including after seeking, pausing and resuming. Select a timed line to seek. Positive offset in milliseconds advances highlighting and negative offset delays it. Toggle Auto-scroll to read at your own pace. The selected track's identity keys both imported lyrics and offset. Deleting a track removes its saved lyrics with the library transaction.

### Signal path and storage

Source container, codec, sample rate, bit depth and bitrate come from local metadata where available. A file MIME type can serve as a fallback format label. Unknown fields remain unknown. AudioContext rate, state, active EQ mode, preamp, enabled filter count and peak warning describe browser processing. During a crossfade the incoming chain is reported. The browser routes audio to the system. Device-side conversions and actual hardware format are not measured.

IndexedDB schema 2 adds iems and lyrics stores without replacing tracks or lists. When a legacy track has no stored source information, the player reads that track on selection. If another tab blocks the upgrade, close it and reload. Clearing site data removes local profiles, links, presets and lyrics. No profile database, lyric service or remote image URL is used.

