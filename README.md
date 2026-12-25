# Esports Video Studio

**A local workflow for planning, editing and reviewing esports videos.**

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

## Run locally

Use Windows and Node.js 24. The core workspace uses built-in Node modules.

```sh
npm test
npm start
```

Open the temporary local URL printed in the terminal. Keep that link private. Media analysis and export need FFmpeg and ffprobe. Some rendering paths also require Playwright and a Chromium browser.

The public edition supports local file handoffs with external AI execution disabled. It includes no production footage or private project history.

---

**More from my creator portfolio**

[Mawo Match Insights](https://github.com/1665740435-Mantou/mawo-lol-insights) · [Orbit Desk Lab](https://github.com/1665740435-Mantou/orbit-desk-lab) · [Golden Path](https://github.com/1665740435-Mantou/golden-path) · [Nuomi Esports News](https://github.com/1665740435-Mantou/nuomi-esports-template) · [Esports Editing Skill](https://github.com/1665740435-Mantou/esports-profile-edit)
