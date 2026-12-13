# Contributing to DAIMAOU//AUDIO — OBSIDIAN

Maintained by IsmaHaa. Use Node.js 22.13 or later in the 22 series, npm ci and npm run dev. Work on one change at a time. Keep fixtures synthetic and keep user audio, private profiles, credentials, screenshots of real collections and environment files out of contributions.

- Keep one active media element, one playback context and one destination. Document any change to routing or DSP math and verify it with the independent response and continuity probes.
- Preserve the IndexedDB schema or provide a tested upgrade path. Do not clear site storage in recovery code.
- Use named Lucide imports and local assets. Keep playback outside lazy workspace boundaries. Maintain keyboard access, safe areas and reduced motion.
- Run the [local verification commands](README.md#development-and-testing) after building. Edge is the default test channel on Windows. Use npm run benchmark for resource changes. See [validation](RELEASE.md).
- Describe the problem, affected files, verification, failure cases and any untested platforms. Update the changelog and roadmap. Review generated screenshots before sharing them.

During the release freeze, limit changes to reproduced release blockers and their regression tests. Use the bug report or feature request template for public discussion. Follow [SECURITY.md](SECURITY.md) for private reports.

The project uses the [MIT license](LICENSE). Publishing requires owner approval.
