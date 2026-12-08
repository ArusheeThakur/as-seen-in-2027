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

// Channel line-up. Everything a channel changes lives in its own entry:
//   card        placeholder colour card on the screen
//   backdrop    studio colour (seen when there's no room image)
//   room        optional full-screen room image in /public (null = colour studio)
//   ambient     ambient (hemisphere) light colour
//   rim         rim light colour (edges of the TV, stand and props)
//   reflections tint mixed into the environment reflections (TV, walnut, metals)
//   accessories which accessories stand in which slot, with their colours
//               (types live in src/accessories/; slots: top-left, top-right,
//               shelf-left, shelf-right)
// The standard accessory set, recoloured per channel. A trend can instead list
// its own accessories (see channel 1) to swap pieces or change materials.
const standardSet = ({ books, lampShade, lampGlow, vase }) => [
  { type: 'vase', slot: 'top-left', tint: vase, flowers: { petals: '#f7f5f0', stems: '#5d7f57', count: 3 } },
  { type: 'lamp', slot: 'top-right', shade: lampShade, glow: lampGlow },
  {
    type: 'books',
    slot: 'shelf-left',
    books: [
      { cover: books[0], title: 'Trend Report' },
      { cover: books[2], title: 'Colour Theory', ink: books[0] },
      { cover: books[1], title: 'As Seen in 2027' },
    ],
  },
  { type: 'glass', slot: 'shelf-right', tint: vase },
];

export const LINEUP = {
  // Test channel with a room image.
  1: {
    name: 'Cool Blue',
    card: '#3d6fb6',
    backdrop: '#b9c9e2',
    room: 'rooms/cool-blue.png',
    ambient: '#a9c2ff',
    rim: '#7fa6ff',
    reflections: { color: '#7fa6ff', strength: 0.45 },
    accessories: [
      {
        type: 'vase',
        slot: 'top-left',
        tint: '#a8c4f0',
        flowers: { petals: '#eef4ff', stems: '#5d7f57', count: 3 },
      },
      { type: 'lamp', slot: 'top-right', shade: '#f3f1ec', glow: '#ffc98a' },
      {
        type: 'books',
        slot: 'shelf-left',
        books: [
          { cover: '#2f4f86', title: 'Cool Blue' },
          { cover: '#e9eef6', title: 'Colour Theory', ink: '#2f4f86' },
          { cover: '#5b7fb8', title: 'Trends 2027' },
        ],
      },
      { type: 'glass', slot: 'shelf-right', tint: '#c9dcff' },
    ],
  },
  2: {
    card: '#f2a541',
    backdrop: '#efd9b6',
    room: null,
    ambient: '#f5e7de',
    rim: '#fad5b8',
    reflections: { color: '#fad5b8', strength: 0.25 },
    accessories: standardSet({ books: ['#bd8a55', '#eeb277', '#efe6d2'], lampShade: '#f4e4cf', lampGlow: '#ffcf96', vase: '#f5e4d8' }),
  },
  3: {
    card: '#3f8f6b',
    backdrop: '#c6d9cc',
    room: null,
    ambient: '#def5e8',
    rim: '#bbf8d8',
    reflections: { color: '#bbf8d8', strength: 0.25 },
    accessories: standardSet({ books: ['#55bd8e', '#78eeb7', '#efe6d2'], lampShade: '#eae3d0', lampGlow: '#ffcf96', vase: '#d8f5e5' }),
  },
  4: {
    card: '#2b59c3',
    backdrop: '#c5cde4',
    room: null,
    ambient: '#dee1f5',
    rim: '#b8c4fa',
    reflections: { color: '#b8c4fa', strength: 0.25 },
    accessories: standardSet({ books: ['#556cbd', '#7791ee', '#efe6d2'], lampShade: '#e9e1d6', lampGlow: '#ffcf96', vase: '#d8ddf5' }),
  },
  5: {
    card: '#9b5de5',
    backdrop: '#dacde9',
    room: null,
    ambient: '#e6def5',
    rim: '#d1b8fa',
    reflections: { color: '#d1b8fa', strength: 0.25 },
    accessories: standardSet({ books: ['#8355bd', '#aa77ee', '#efe6d2'], lampShade: '#ede1d9', lampGlow: '#ffcf96', vase: '#e2d8f5' }),
  },
  6: {
    card: '#f15bb5',
    backdrop: '#efc8dc',
    room: null,
    ambient: '#f5dee9',
    rim: '#fab8da',
    reflections: { color: '#fab8da', strength: 0.25 },
    accessories: standardSet({ books: ['#bd5591', '#ee77ba', '#efe6d2'], lampShade: '#f4e1d5', lampGlow: '#ffcf96', vase: '#f5d8e6' }),
  },
  7: {
    card: '#00a6a6',
    backdrop: '#c0dcd9',
    room: null,
    ambient: '#def5f5',
    rim: '#b8fafa',
    reflections: { color: '#b8fafa', strength: 0.25 },
    accessories: standardSet({ books: ['#55bdbd', '#77eeee', '#efe6d2'], lampShade: '#e9e4d4', lampGlow: '#ffcf96', vase: '#d8f5f5' }),
  },
  8: {
    card: '#7a3e2b',
    backdrop: '#d9c2b6',
    room: null,
    ambient: '#f5e1de',
    rim: '#fac4b8',
    reflections: { color: '#fac4b8', strength: 0.25 },
    accessories: standardSet({ books: ['#bd6c55', '#ee9077', '#efe6d2'], lampShade: '#ebe0ce', lampGlow: '#ffcf96', vase: '#f5ddd8' }),
  },
  9: {
    card: '#b5c22c',
    backdrop: '#dfe1bf',
    room: null,
    ambient: '#f1f5de',
    rim: '#f2fab8',
    reflections: { color: '#f2fab8', strength: 0.25 },
    accessories: standardSet({ books: ['#b2bd55', '#e1ee77', '#efe6d2'], lampShade: '#efe6ce', lampGlow: '#ffcf96', vase: '#f1f5d8' }),
  },
  10: {
    card: '#1f2a44',
    backdrop: '#c4c7d0',
    room: null,
    ambient: '#dee3f5',
    rim: '#bfccf6',
    reflections: { color: '#bfccf6', strength: 0.25 },
    accessories: standardSet({ books: ['#5f7ab9', '#82a0e9', '#efe6d2'], lampShade: '#e9e0cf', lampGlow: '#ffcf96', vase: '#d8dff5' }),
  },
  11: {
    card: '#ff8c61',
    backdrop: '#f3d3c3',
    room: null,
    ambient: '#f5e2de',
    rim: '#fac5b8',
    reflections: { color: '#fac5b8', strength: 0.25 },
    accessories: standardSet({ books: ['#bd6f55', '#ee9377', '#efe6d2'], lampShade: '#f5e3d0', lampGlow: '#ffcf96', vase: '#f5ddd8' }),
  },
  12: {
    card: '#6c4675',
    backdrop: '#d6c5d7',
    room: null,
    ambient: '#efdef4',
    rim: '#e8c5f2',
    reflections: { color: '#e8c5f2', strength: 0.25 },
    accessories: standardSet({ books: ['#a56db2', '#d292e1', '#efe6d2'], lampShade: '#ebe0d1', lampGlow: '#ffcf96', vase: '#eddaf3' }),
  },
};
