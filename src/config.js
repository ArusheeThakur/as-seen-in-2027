// Central knobs for the piece. Each channel sets its own backdrop (see LINEUP);
// BACKDROP is the neutral studio colour.
// You can also try colours live: add ?bg=c8d6c1 to the URL, or call
// window.studio.setBackdrop('#c8d6c1') from the console.
export const BACKDROP = '#d9b8ad';

export const PALETTE = {
  cream: '#efe2c6',
  bezel: '#2b221d',
  wood: '#6b3f26',
  brass: '#e2b35c',
  chrome: '#d9d9d6',
};

// Resolve a file in /public so it works under the GitHub Pages subpath.
export const asset = (path) => `${import.meta.env.BASE_URL}${path.replace(/^\//, '')}`;

// Stage 2 placeholder line-up: one plain colour card per channel (1-12), and the
// studio colour the backdrop fades to while that channel is on.
export const LINEUP = {
  // First channel on the dial: Cool Blue, with its own room image.
  1: {
    name: 'Cool Blue',
    card: '#3d6fb6',
    backdrop: '#b9c9e2',
    room: 'rooms/cool-blue.png',
    light: '#8fb0ff',
    books: ['#2f4f86', '#5b7fb8', '#e9eef6', '#40628f', '#a9bfdf'],
    lamp: '#f3f1ec',
  },
  2: { card: '#f2a541', backdrop: '#efd9b6' },
  3: { card: '#3f8f6b', backdrop: '#c6d9cc' },
  4: { card: '#2b59c3', backdrop: '#c5cde4' },
  5: { card: '#9b5de5', backdrop: '#dacde9' },
  6: { card: '#f15bb5', backdrop: '#efc8dc' },
  7: { card: '#00a6a6', backdrop: '#c0dcd9' },
  8: { card: '#7a3e2b', backdrop: '#d9c2b6' },
  9: { card: '#b5c22c', backdrop: '#dfe1bf' },
  10: { card: '#1f2a44', backdrop: '#c4c7d0' },
  11: { card: '#ff8c61', backdrop: '#f3d3c3' },
  12: { card: '#6c4675', backdrop: '#d6c5d7' },
};
