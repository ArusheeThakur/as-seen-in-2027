import { loadFont as loadBodoni } from '@remotion/google-fonts/BodoniModa';
import { loadFont as loadJost } from '@remotion/google-fonts/Jost';
import { loadFont as loadFraunces } from '@remotion/google-fonts/Fraunces';

// High-contrast editorial serif for display type; a plain geometric sans for small labels only.
export const serif = loadBodoni('normal', { weights: ['400', '500'], subsets: ['latin'] }).fontFamily;
loadBodoni('italic', { weights: ['400'], subsets: ['latin'] });
export const sans = loadJost('normal', { weights: ['400'], subsets: ['latin'] }).fontFamily;

export const IVORY = '#f3e8d2';

// Chunky, soft-edged display serif with a 1960s fashion-ad feel (black weight and italics), for bolder spots.
export const display = loadFraunces('normal', { weights: ['600', '900'], subsets: ['latin'] }).fontFamily;
loadFraunces('italic', { weights: ['600', '700'], subsets: ['latin'] });
export const label = loadJost('normal', { weights: ['600'], subsets: ['latin'] }).fontFamily;
