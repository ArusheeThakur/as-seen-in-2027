// Renders review stills: node scripts/stills.mjs Royalberry 0 60 120 ...
import { bundle } from '@remotion/bundler';
import { renderStill, selectComposition } from '@remotion/renderer';
import { mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const [id = 'Royalberry', ...frames] = process.argv.slice(2);
const serveUrl = await bundle({ entryPoint: fileURLToPath(new URL('../src/index.ts', import.meta.url)) });
const composition = await selectComposition({ serveUrl, id });
mkdirSync('out/stills', { recursive: true });
for (const frame of frames.map(Number)) {
  await renderStill({ serveUrl, composition, frame, output: `out/stills/${id}-${frame}.jpg`, imageFormat: 'jpeg', jpegQuality: 85, scale: 0.5 });
  console.log('still', frame);
}
