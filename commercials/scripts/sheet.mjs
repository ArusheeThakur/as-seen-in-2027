// Contact sheet of review stills: node scripts/sheet.mjs out/sheet.jpg a.jpg b.jpg ...
import sharp from 'sharp';
const [out, ...files] = process.argv.slice(2);
const W = 480, H = 360, cols = 3;
const rows = Math.ceil(files.length / cols);
const tiles = await Promise.all(files.map(async (f, i) => ({ input: await sharp(f).resize(W, H).toBuffer(), left: (i % cols) * (W + 6), top: Math.floor(i / cols) * (H + 6) })));
await sharp({ create: { width: cols * (W + 6), height: rows * (H + 6), channels: 3, background: '#111' } }).composite(tiles).jpeg({ quality: 85 }).toFile(out);
