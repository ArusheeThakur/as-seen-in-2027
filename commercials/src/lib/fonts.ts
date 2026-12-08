import { loadFont as loadBodoni } from '@remotion/google-fonts/BodoniModa';
import { loadFont as loadJost } from '@remotion/google-fonts/Jost';

// High-contrast editorial serif for display type; a plain geometric sans for small labels only.
export const serif = loadBodoni('normal', { weights: ['400', '500'], subsets: ['latin'] }).fontFamily;
loadBodoni('italic', { weights: ['400'], subsets: ['latin'] });
export const sans = loadJost('normal', { weights: ['400'], subsets: ['latin'] }).fontFamily;

export const IVORY = '#f3e8d2';
