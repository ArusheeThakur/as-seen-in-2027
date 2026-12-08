# Channel 27 commercials

Remotion project for the commercials that play on the TV. Each commercial is a
10-second, 1440 × 1080, 30 fps composition (`src/lib/spot.ts`), built from
layered still artwork with frame-driven 2.5D motion: no CRT effects baked in,
since the TV's shader adds scanlines, curvature and static.

```bash
cd commercials
npm install
npm run studio                 # preview and scrub in Remotion Studio
npm run render -- Royalberry   # soundtrack, master and web version
```

Remotion's headless Chrome crashes on start (`Target closed`, with `icu_util ... Check failed` in a
`--log=verbose` run) if the project's path contains spaces. Copy
`node_modules/.remotion/chrome-headless-shell/<version>/mac-arm64/chrome-headless-shell-mac-arm64/` to a path
without spaces and set `REMOTION_BROWSER_EXECUTABLE` to the `chrome-headless-shell` inside it; `render` and
`stills` both use it.

`render` writes:
- `renders/<name>-master.mp4`: 1440 × 1080 H.264 (CRF 16) with AAC 320k, the master.
- `../public/commercials/<name>.mp4`: 1024 × 768 H.264 (CRF 25) with AAC 128k, fast-start. The site plays this one.

Review stills: `node scripts/stills.mjs Royalberry 0 90 180 270`, then `node scripts/sheet.mjs out/sheet.jpg out/stills/*.jpg`.

## Layout

- `src/lib/`: shared pieces for every channel.
  - `spot.ts`: format and safe area.
  - `motion.ts`: easing, tweens, curved paths, looping drift.
  - `Layer.tsx`: cut-out and full-frame plates.
  - `LightSweep.tsx`: a highlight clipped to a cut-out's alpha.
  - `Reveal.tsx`: the slow type reveal.
  - `fonts.ts`: Bodoni Moda, Jost and the ivory colour.
- `src/<channel>/`: the channel's composition. Cue times and placements sit at the top of the file.
- `scripts/soundtrack.mjs`: procedural soundtracks built with `scripts/lib/synth.mjs` (a bed, glass chimes, fabric whooshes, a low swell). They're deterministic, and the bed repeats exactly every 10 s so the loop is seamless.
- `public/<channel>/`: the channel's artwork and generated soundtrack.

## Assets (per channel, in `public/<channel>/`)

| File | Size | Alpha | Notes |
| --- | --- | --- | --- |
| `<channel>-background.png` | ≥ 1440 × 1080, 4:3 | no | Empty studio, no objects or text. Cover-fitted. |
| `<channel>-bottle.png` (the product) | ~1200 px tall | yes, genuine | Isolated, with margin around it, no lettering. Labels are typeset in code. |
| `<channel>-red-ribbon.png`, `<channel>-purple-ribbon.png` | ~2200 × 720 | yes, genuine | Isolated, edges fully inside the frame. |
| `<channel>-red-macro.png`, `<channel>-purple-macro.png` | ≥ 1440 × 1080, 4:3 | no | Full-frame macro textures. |

Keep typography, labels, highlights, shadows and transitions in code, not in the artwork.

## Safe area and the TV

The TV's tube is about 1.43:1, so on the TV the 4:3 picture is cover-cropped by
about 3.4% at the top and bottom. Keep important type and product inside the
central 80% (`SAFE` in `spot.ts`).

## Adding a channel's commercial

1. Put its artwork in `public/<channel>/` and write `src/<channel>/<Name>.tsx`.
2. Register it in `src/Root.tsx` and add its soundtrack to `scripts/soundtrack.mjs`.
3. Render, then set `commercial: { src: 'commercials/<name>.mp4', aspect: 4 / 3 }` in the trend module (`src/trends/`).

The TV then loops the film while that channel is on, starts it from the top on
each tune-in (under the static), pauses it on other channels, and plays its
sound from the viewer's first click or key press.
