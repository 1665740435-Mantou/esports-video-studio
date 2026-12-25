# Esports Video Studio

**A local workflow for planning, editing and reviewing esports videos.**

**[Source license and exclusions](LICENSING.md)** — MIT covers the listed editor, local service, export code and tests. Artwork, workflow data, recordings and external tools remain separate.

## Start a local workspace

Use Node.js 24 and npm. Windows is the tested desktop platform. Run the commands from the repository root.

```
npm ci --ignore-scripts
npm test
npm start
```

The tests build the HTML and run against disposable workspaces. Start prints a temporary loopback URL. Open the entire URL in a local browser and keep it private. Use Ctrl+C to stop. Projects live under `workspace/Projects/`. External AI execution is disabled.

### Try a one-second export

Install FFmpeg with libx264 and AAC support and ffprobe on PATH. Use a build supporting `-/filter_complex`. Install Chrome or Edge, or set `STUDIO_BROWSER` to the absolute executable path of a compatible Chrome Headless Shell. The locked playwright-core package supplies the driver. A browser binary is separate.

```
npm run example
```

[The example](examples/export.mjs) creates a synthetic card and silence in a temporary workspace, uploads it to the local service, reads the waveform, renders a caption and checks the saved recipe. Expect a 1920 × 1080 H.264 output with audio and `recipeFrames` equal to 24. The example deletes its temporary project when it ends.

If the browser closes at launch, set `STUDIO_BROWSER` explicitly and retry. The editor and revision tests work without exporting. Use the generated HTML through the server so session and save checks are active.

“Slow down the teamfight” gives an editor very little to work with. I built this workspace to tie a note to a precise frame range, explain why the shot matters and keep the rest of the cut intact.

![A sample mid-jungle story moving from pitch to research and script review](preview/workflow.png)

## Turn a review note into an edit

Take a fictional mid-jungle debut. A reviewer wants viewers to see the lane state before both players rotate. A useful note might read like this.

> Keep the two seconds before the jungler enters the river. The mid wave explains why the roam costs CS. Leave the voiceover and the fight itself unchanged.

1. Start with **Edit a video** and load a clip you have permission to use.
2. In **Motion & review**, step one frame with the arrow keys or ten with Shift. Press I and O to select a range. The out frame is excluded. Press M to place a marker.
3. Write down what should change and what should stay. Send the selected section back for revision.
4. Check the new cut immediately before and after the selection. Keep a note about anything worth checking on the next episode.

![Starting a project from a pitch, a script, narration or an existing cut](preview/start.png)

## Why the handoff matters

Two reviewers can start with the same file and save at different times. The [local service](studio/host.mjs) checks the saved revision before accepting an update. The [regression test](smoke.test.mjs) verifies that a stale edit cannot overwrite a newer note.

The [workflow](studio/workflow.js) connects 22 production steps, from the opening question through source verification, recording and retrospective. Each step has a goal, an owner and an acceptance checklist. The [timeline](studio/ruler.js) and [export code](studio/render.mjs) handle frame selection and sample cuts.

## Project notes

[Contributing](CONTRIBUTING.md) · [Security](SECURITY.md) · [Version and roadmap](ROADMAP.md) · [Licensing and attribution](LICENSING.md)
