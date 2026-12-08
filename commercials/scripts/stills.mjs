// Renders review stills: node scripts/stills.mjs Royalberry 0 60 120 ...
import { bundle } from '@remotion/bundler';
import { renderStill, selectComposition } from '@remotion/renderer';
import { mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const [id = 'Royalberry', ...frames] = process.argv.slice(2);
const serveUrl = await bundle({ entryPoint: fileURLToPath(new URL('../src/index.ts', import.meta.url)) });
// Chrome's headless shell can't start from a path with spaces in it; point
// REMOTION_BROWSER_EXECUTABLE at a copy elsewhere if the project's path has any.
const browserExecutable = process.env.REMOTION_BROWSER_EXECUTABLE ?? null;
const composition = await selectComposition({ serveUrl, id, browserExecutable });
mkdirSync('out/stills', { recursive: true });
for (const frame of frames.map(Number)) {
  await renderStill({ serveUrl, composition, frame, output: `out/stills/${id}-${frame}.jpg`, imageFormat: 'jpeg', jpegQuality: 85, scale: 0.5, browserExecutable });
  console.log('still', frame);
}
