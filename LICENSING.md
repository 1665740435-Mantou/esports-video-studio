# Licensing and attribution

Copyright (c) 2026 1665740435-Mantou

The copyright holder licenses the original project code in the files listed below under the [MIT License](LICENSES/MIT.txt), subject to the exclusions on this page. This includes earlier and newly added code, whether written directly or with AI assistance, to the extent the holder has the right to license it.

The list applies even where a file has no SPDX header. A listed file can contain excluded material. Include the MIT copyright and permission notice with copies or substantial portions of the covered code. Preserve all existing notices.

## Covered source files

Paths are relative to the repository root. Only the listed paths are included.

### Service, build and media processing

- [`start.mjs`](start.mjs)
- [`studio/build.mjs`](studio/build.mjs)
- [`studio/host.mjs`](studio/host.mjs)
- [`studio/kinetics.mjs`](studio/kinetics.mjs)
- [`studio/local-tools.mjs`](studio/local-tools.mjs)
- [`studio/peaks.mjs`](studio/peaks.mjs)
- [`studio/production.mjs`](studio/production.mjs)
- [`studio/render.mjs`](studio/render.mjs)

### Editor and preview

- [`studio/boot.js`](studio/boot.js)
- [`studio/bridge.js`](studio/bridge.js)
- [`studio/core.js`](studio/core.js)
- [`studio/frames.js`](studio/frames.js)
- [`studio/motion.js`](studio/motion.js)
- [`studio/ruler.js`](studio/ruler.js)
- [`studio/sample.js`](studio/sample.js)
- [`studio/start.js`](studio/start.js)
- [`studio/storage.js`](studio/storage.js)
- [`studio/workflow.js`](studio/workflow.js)

### Interface structure and styles

- [`studio/base.css`](studio/base.css)
- [`studio/motion.css`](studio/motion.css)
- [`studio/shell.html`](studio/shell.html)
- [`studio/studio.css`](studio/studio.css)

### Example program and tests

- [`examples/export.mjs`](examples/export.mjs)
- [`smoke.test.mjs`](smoke.test.mjs)
- [`tests/media.test.mjs`](tests/media.test.mjs)

## Scope limits

Files outside the list receive no new license here. This includes the documentation, repository metadata, CI workflows and JSON configuration. Third-party and unverified external code, dependencies, data and fixtures, identity marks, fonts, artwork, images, audio, video and other media are excluded even when embedded in a listed file. MIT covers the test logic. Test inputs and generated media stay outside the grant.

Imports, builds and bundled copies do not extend this grant. Existing licenses and copyright notices continue to apply. No trademark or endorsement rights are granted.

## Workstation content and artwork

The local server, tool discovery, workflow logic, preview and export implementations are covered. These items remain outside the grant even where they share a source file with that logic.

- `studio/workflow.js` contains the `iconPaths` drawings. Their origin is unverified. The icon-rendering and workflow code is covered.
- `studio/shell.html` embeds the workstation's brand SVG. The mark and brand identity are excluded.
- `studio/motion.js` includes the scenery in `landscape()` and the sample content in `demoCues`. Exclude that illustration and demo data. The timeline, layer, seeking and playback logic is covered.
- `studio/defaults.json` contains workflow data and bundled written material. It is excluded in full, along with `preview/start.png`, `preview/workflow.png`, project files, imported media, captions and generated test cards, audio and exports.

The CSS references installed fonts such as Microsoft YaHei UI and STZhongsong. No font files are supplied.

## External software

The lock pins playwright-core 1.66.0 (Apache-2.0). Its LICENSE, NOTICE and ThirdPartyNotices.txt remain in the installed package. Chromium or Chrome, Edge, FFmpeg, ffprobe and codec libraries are separate installations with their own notices. Record the exact build and configuration before considering redistribution.
