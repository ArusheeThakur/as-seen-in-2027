# Claude Code handoff: As Seen in 2027

Hand this file to the next Claude Code session. **Royalberry is locked and should not be changed.** The next channel is **Plaid**.

## Project

- **What it is:** a retro TV in a 3D room. Turning the channel knob changes the room, the TV's colourway, the props and the commercial on screen. Each channel is one Pinterest Predicts 2027 trend.
- **Repo:** https://github.com/ArusheeThakur/as-seen-in-2027 (branch `main`).
- **Live site:** https://arusheethakur.github.io/as-seen-in-2027/. GitHub Pages deploys on every push to `main` (`.github/workflows/deploy.yml`).
- **Stack:** Vite, Three.js r187, GSAP and GLSL for the site; Remotion 4 for the commercials (`commercials/`).
- **Getting started:** the last session ran in a temporary folder that the app deletes. Start by cloning the repo into a real folder:
  ```bash
  git clone https://github.com/ArusheeThakur/as-seen-in-2027.git
  cd as-seen-in-2027 && npm install && npm run dev
  cd commercials && npm install   # only needed to make or re-render commercials
  ```
- **Source material** for the trends is in `~/Downloads/Pintrest Predicts 2027/`. The Royalberry master prompt and the original artwork are in `untitled folder/` there.

## How the user works

- Work in stages and stop after each one for review. Make small, targeted edits.
- Don't start another channel until asked. Plaid is next; nothing for it exists yet.
- Always preserve the TV's functionality: the knob (click, drag, arrow keys), the static burst, the CRT shader, the detent clicks and the intro dolly.
- Keep every trend's values in its own module in `src/trends/`. Don't hardcode trend colours anywhere else.
- Verify in the browser before reporting: default view, close-ups, switching channels both ways, a portrait size (600×900) and an ultra-wide size (1800×600), and the console.
- Commit with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`, push, then check the Pages run and the live site. A browser may serve the previous build from cache, so add `?v=<sha>` to the URL.
- Give the result in plain language with a preview.

## Architecture (site, `src/`)

| File | Role |
| --- | --- |
| `config.js` | `LINEUP` (channels 1–12), `ROOM_FORMAT`, `DEFAULT_LIGHTING`, `CLASSIC_FINISH`, plus `lightingFor(ch)` and `finishFor(ch)`, which merge a trend's values over the defaults. |
| `trends/royalberry.js` | Everything Royalberry changes, as the model for new trends: `card`, `backdrop`, `room`, `lighting`, `finish`, `accessories`, `commercial`. |
| `room.js` | `room.apply(ch)`: crossfades the room under the static and blends lights, shadow strength, finish, environment reflections and accessory sets. Room images are cover-fitted and lined up to the floor line, never stretched. |
| `finish.js` | Per-channel TV and console colourways: body, bezel, metal, panel and console wood tint and grain, dial colours. Values blend across under the static. |
| `accessories/` | Reusable prop types: `glass-vase`, `mushroom-lamp` (with a `halo` glow option), `jewellery-box`, `cherry-sculpture` (with a `knot` height option) and `model` for glTF files. Shared materials and shapes live in `accessories/lib/`. Slots: `top-left`, `top-right`, `shelf-left`, `shelf-center`, `shelf-right`. Add `?slots` to the URL to see them. |
| `broadcast.js` | The picture on screen: the channel's `commercial` video (looping `VideoTexture`) or a colour card. It restarts the film on tune-in, pauses other channels' films, unlocks sound on the first click or key press, and has `setVolume()`. |
| `crt.js` | The CRT shader. `uFit` cover-crops the picture to the tube (about 1.43:1). `uDecode` decodes sRGB for video, because a custom shader doesn't get three.js's video decode. |
| `tv.js`, `stand.js` | TV and console geometry. Don't change it; restyle through `finish` instead. The "Channel 27" plate has been removed. |
| `tuner.js` | Channel knob, static burst, `onTune`. |
| `shadows.js` | Contact shadows, scaled by each channel's `lighting.shadows`. |

**Debugging:** `window.studio` exposes `scene`, `camera`, `tv`, `stand`, `room`, `accessories`, `crt`, `tuner` (`next()`, `prev()`, `channel`) and `broadcast`.

**Gotcha:** `camera.setViewOffset` close-ups zoom the 3D scene but not the backdrop. Use them only to inspect objects.

## Commercials (`commercials/`, Remotion)

- **Format:** 1440×1080, 30 fps, 300 frames (exactly 10 s). The safe area is the central 80% (`src/lib/spot.ts`).
- **Shared library:** `src/lib/` has `motion.ts`, `Layer.tsx` (2.5D cut-outs and plates), `LightSweep.tsx`, `Reveal.tsx` and `fonts.ts` (Bodoni Moda, Jost and the ivory colour `#f3e8d2`).
- **Royalberry spot:** `src/royalberry/Royalberry.tsx`, with cue times at the top of the file.
- **Sound:** `scripts/soundtrack.mjs` uses `scripts/lib/synth.mjs`. It's procedural and deterministic, and the bed is periodic over 10 s so the loop is seamless.
- **Render:** `npm run render -- <Id>` writes `renders/<id>-master.mp4` (CRF 16, AAC 320k) and `../public/commercials/<id>.mp4` (1024×768, CRF 25, AAC 128k, fast start).
- **Review stills:** `node scripts/stills.mjs <Id> 0 90 180 270`, then `node scripts/sheet.mjs out/sheet.jpg out/stills/*.jpg`.
- **Assets** go in `public/<channel>/`, with genuine alpha on the cut-outs. Labels, type, highlights and transitions stay in code. See `commercials/README.md` for the per-asset table.
- **Hooking it up:** set `commercial: { src: 'commercials/<name>.mp4', aspect: 4 / 3 }` in the trend module.

## Royalberry (channel 1): locked

Channel 1 has the following. Leave all of it unchanged.

- **Room:** `public/rooms/royalberry.png`, with its floor line at row 789 of 941 and `wallZ` −1.7.
- **Lighting:** warm sun from the left, a warm rim light, berry reflections, shadows ×1.15.
- **TV finish:**
  - plum enamel `#572354` (clearcoat 0.82)
  - near-black aubergine bezel `#1a0b18`
  - antique brass `#B89B62`
  - panel wood `#43241F`
  - console wood `#3b1e14`
  - ivory dial numerals
- **Props:** a cherry-glass vase with purple orchids (top-left), a purple mushroom lamp with a halo (top-right), a burgundy velvet box (shelf-left) and ceramic cherries (shelf-right). The box and cherries are about 20% larger than the first version.
- **Commercial:** "Royalberry, Eau de 2027". The end card reads ROYALBERRY / *Subtlety is / out of season.* / EAU DE 2027.

## Other channels

- Channels 2–11 are placeholder colour cards built with `plain(...)`.
- Channel 12 is "Cool Blue (test)". It's a pipeline test only; don't treat its blue as a design choice.
- Every channel without a `finish` keeps the original cream-and-walnut TV (`CLASSIC_FINISH`).

## Starting Plaid

1. Ask for the Plaid brief, room image and artwork, or find them in `~/Downloads/Pintrest Predicts 2027/`.
2. Ask which channel number Plaid takes, then make `src/trends/plaid.js` modelled on `royalberry.js`. Plug it into `LINEUP`.
3. Follow the same order as Royalberry, stopping for review after each step:
   1. room
   2. accessories
   3. TV and console colourway (`finish`)
   4. commercial (copy `commercials/src/royalberry/` as a starting point, register it in `Root.tsx`, add its soundtrack)
4. Reuse the accessory types and the commercial library where they fit, and add new reusable types rather than one-offs.

## Known gaps

- The volume knob is decorative and there's no power control. Films play at 80% volume, and `broadcast.setVolume()` is ready for a real control.
- The Royalberry commercial has been checked as stills and on the TV, but not watched in full with sound by Claude.
- `commercials/node_modules` and `commercials/out` aren't committed. Run `npm install` in `commercials/` before rendering.
