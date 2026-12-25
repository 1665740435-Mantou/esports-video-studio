# Contributing to Video Studio

Run `npm ci --ignore-scripts` and `npm test` on Node.js 24. The build combines the scripts into two offline HTML files. Edit the inputs under `studio/`. Keep generated `app.html`, `frames.html` and the workspace out of version control.

## Choose a check that exercises the edit

- Host changes belong in `studio/host.mjs`. Use `tests/media.test.mjs` to create a fresh root and an ephemeral local server. For writes, assert the status and read back the final content. For seeks, check the actual bytes and response range.
- For editor changes run `npm start`. Check the selection at frame zero and the last selected frame. Edit intervals exclude the out frame. HTTP byte ranges include both ends.
- For export or tool discovery, run `npm run example` with the prerequisites in the README. Record input fps, output dimensions and recipe frame count. Use a synthetic test card. CI covers the host and build without a browser or encoder.

Describe the steps and list skipped checks. Omit session URLs, file paths, user media and project metadata from the pull request.

## Review and rights

Use a focused branch. Explain the observed problem, why the fix works and which checks you ran. Add only material you have permission to contribute. Identify the author, source and terms for any new file or dependency. Keep existing notices. Follow [the file-level license list](LICENSING.md) and use [private reporting](SECURITY.md) for sensitive issues.
