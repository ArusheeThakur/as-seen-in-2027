# As Seen in 2027

A retro TV that broadcasts tiny commercials for Pinterest's 2027 trends.
Built with Vite, Three.js, GSAP and custom GLSL shaders.

Live: https://arusheethakur.github.io/as-seen-in-2027/

```bash
npm install
npm run dev
```

- Backdrop colour: `BACKDROP` in `src/config.js` (or `?bg=c8d6c1` in the URL).
- The TV screen is its own mesh (`window.studio.tv.screen`) with clean 0–1 UVs, ready for a render target.
- Pushing to `main` builds and deploys to GitHub Pages.

## Adding a trend channel

Each trend lives in its own module in `src/trends/` (see `royalberry.js`), plugged into `LINEUP` in `src/config.js`. A module holds the trend's room, lighting and accessories.

Reusable accessory types in `src/accessories/` can be restyled per trend:
- `glass-vase`: sculptural glass vase with orchids.
- `mushroom-lamp`: glass mushroom lamp with its own warm light.
- `jewellery-box`: velvet jewellery box.
- `cherry-sculpture`: glazed ceramic cherries with brass stems.

They share the materials in `accessories/lib/materials.js` (glass, brushed and polished metal, velvet, glazed ceramic, botanical) and the shape helpers in `accessories/lib/shapes.js` (hollow turned glass, petals and leaves, stems, fruit).

1. **Room image.** Put the image in `public/rooms/` and set `room: 'rooms/<name>.png'`. Make it to `ROOM_FORMAT`:
   - 16:9 (e.g. 2560 × 1440), eye level, straight on.
   - The wall meets the floor 79% of the way down.
   - The middle of the frame is left clear for the TV and console.

   Images are cover-fit and never stretched. The room crossfades in under the static.
   If an image's floor line differs, use `room: { image, floorLine, wallZ }`. `floorLine` is where its wall meets its floor (a fraction from the top). `wallZ` is how far back its wall stands. The image is slid and zoomed only as much as needed to line up, and the camera never moves (see Royalberry).
2. **Lighting.** Set `lighting` with any of `ambient`, `key`, `fill` and `rim` (each `{ color, intensity }`), plus `shadows` and `reflections`. Intensities multiply the base rig, so 1 means unchanged. Anything you leave out uses `DEFAULT_LIGHTING`.
3. **Accessories.** List the trend's own pieces in `accessories`, e.g.
   ```js
   { type: 'model', src: 'accessories/vase.glb', slot: 'top-left',
     position: [-0.1, 0, 0], rotation: [0, 20, 0], scale: 1.2,
     materials: { '*': { color: '#d8c3a5', roughness: 0.6 } },
     animation: { type: 'sway' } }
   ```
   - Slots: `top-left`, `top-right`, `shelf-left`, `shelf-center`, `shelf-right`. Add `?slots` to the URL to see them marked.
   - Contact shadows are added automatically (`shadow: false` to skip).
   - Animations: `sway`, `bob`, `spin`, `breathe`.
   - Procedural pieces: write a factory in `src/accessories/` and register it in `ACCESSORY_TYPES`.
4. **TV colourway.** Set `finish` to restyle the TV and console without touching their shape. Anything you leave out keeps the original cream-and-walnut finish (`CLASSIC_FINISH` in `src/config.js`), e.g.
   ```js
   finish: {
     body: { color: '#572354', roughness: 0.24, clearcoat: 1 },   // enamel
     bezel: { color: '#32182E' },
     metal: { color: '#B89B62', roughness: 0.3 },                  // legs, antennas, knobs, trim, badge, console legs and handles
     panelWood: { color: '#43241F', grain: 0.8 },                  // control panel; grain 1 = as made, 0 = flat
     dial: { face: '#1c0f1a', ink: '#efe3c8' },
     console: { color: '#3b1e14', grain: 0.75 },
   }
   ```
   Finishes ease across under the static when the channel changes. Environment lighting stays under `lighting`.
5. **Commercial.** Make it in `commercials/` (Remotion; see `commercials/README.md`) and set `commercial: { src: 'commercials/<name>.mp4', aspect: 4 / 3 }`. It loops on the TV while the channel is on, cropped to the tube, never stretched.
