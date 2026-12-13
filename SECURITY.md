# Reporting security issues

Contact IsmaHaa privately through the repository's private vulnerability reporting option if enabled. Otherwise ask the maintainer for a private contact channel without disclosing details publicly. Include the version, browser, reproduction steps, expected impact and a minimal synthetic fixture. Never send a private collection, credential or real personal metadata.

The current review target is v1.0.0-rc.3. Do not put vulnerability details in a public bug report. For local reproduction, use a separate browser profile and a synthetic library.

## Boundaries

Audio, artwork, lyrics, measurements and profiles are processed locally. There is no account, upload endpoint, analytics SDK or remote lyrics service. Browser Media Session may show artwork and titles on the lock screen. System extensions, other apps sharing the same origin and anyone with access to the browser profile are outside this isolation boundary. Use a dedicated origin for sensitive collections. IndexedDB and localStorage are not encrypted by this app.

The production HTML limits scripts, workers, network requests and manifest loading to the origin. Blob URLs support local media and pictures. Data URLs support embedded images. Inline styles are needed for chart positions and dynamic colors. Inline scripts and object embedding are blocked. A meta CSP cannot set frame-ancestors. Configure HTTP headers separately if your host permits. Do not add a remote script or untrusted HTML rendering.

## Import handling

- Audio candidates must be 12 bytes to 2 GiB. Common container signatures or a short browser metadata probe screen the input. A signature does not establish decodability. Metadata parsing limits individual allocations to 32 MiB and entries to 10,000. Malformed tags may fall back to the filename.
- Decodable PNG, JPEG and WebP covers up to 8 MiB and 24 MP are retained. Device photos are limited to 3 MiB and 24 MP. Decoding itself may require additional memory.
- Text imports require the expected extension and UTF-8. NUL bytes are rejected. Lyrics allow 1 MiB and 10,000 expanded lines. EQ files allow 128 KiB. Measurements allow 4 MiB and 50,000 points. IEM JSON allows 10 MiB, validates fields and creates a fresh ID.
- Keep local originals. A quota failure can prevent writes, browser eviction may remove data, and session-only changes disappear on reload. Close active tabs after playback before updating.

Run npm audit and review lockfile changes. A clean advisory report and automated tests cannot establish absence of vulnerabilities.
