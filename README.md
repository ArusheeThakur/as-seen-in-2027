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
