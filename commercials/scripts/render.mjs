// Renders a commercial and its web version:
//   node scripts/render.mjs Royalberry
// renders/<id>-master.mp4   1440×1080 H.264 (CRF 16) + AAC 320k, the archival master
// ../public/commercials/<id>.mp4   1024×768 H.264 (CRF 25) + AAC 128k, fast-start, played on the TV
import { bundle } from '@remotion/bundler';
import { renderMedia, selectComposition } from '@remotion/renderer';
import { execFileSync } from 'node:child_process';
import { mkdirSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const id = process.argv[2] ?? 'Royalberry';
const slug = id.toLowerCase();
const root = fileURLToPath(new URL('..', import.meta.url));
const master = `${root}renders/${slug}-master.mp4`;
const web = `${root}../public/commercials/${slug}.mp4`;

execFileSync('node', ['scripts/soundtrack.mjs'], { cwd: root, stdio: 'inherit' });

const serveUrl = await bundle({ entryPoint: `${root}src/index.ts` });
// Chrome's headless shell can't start from a path with spaces in it; point
// REMOTION_BROWSER_EXECUTABLE at a copy elsewhere if the project's path has any.
const browserExecutable = process.env.REMOTION_BROWSER_EXECUTABLE ?? null;
const composition = await selectComposition({ serveUrl, id, browserExecutable });
mkdirSync(`${root}renders`, { recursive: true });
let last = -1;
await renderMedia({
  serveUrl,
  composition,
  codec: 'h264',
  crf: 16,
  pixelFormat: 'yuv420p',
  imageFormat: 'png',
  audioCodec: 'aac',
  audioBitrate: '320k',
  outputLocation: master,
  browserExecutable,
  onProgress: ({ progress }) => {
    const p = Math.floor(progress * 10);
    if (p !== last) console.log(`rendering ${id}: ${p * 10}%`), (last = p);
  },
});

// Web version, transcoded with Remotion's bundled ffmpeg.
mkdirSync(`${root}../public/commercials`, { recursive: true });
execFileSync('npx', ['remotion', 'ffmpeg', '-y', '-loglevel', 'error', '-i', master,
  '-vf', 'scale=1024:768:flags=lanczos', '-c:v', 'libx264', '-preset', 'slow', '-crf', '25', '-profile:v', 'main', '-pix_fmt', 'yuv420p',
  '-c:a', 'aac', '-b:a', '128k', '-ar', '48000', '-movflags', '+faststart', web], { cwd: root, stdio: 'inherit' });

const mb = (f) => (statSync(f).size / 1e6).toFixed(2) + ' MB';
console.log(`master ${master} (${mb(master)})\nweb    ${web} (${mb(web)})`);
