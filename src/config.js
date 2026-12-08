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
//   accessories book covers, lamp shade + glow, glass vase tint
export const LINEUP = {
  // Test channel with a room image.
  1: {
    name: 'Cool Blue',
    card: '#3d6fb6',
    backdrop: '#b9c9e2',
    room: 'rooms/cool-blue.png',
    ambient: '#a9c2ff',
    rim: '#7fa6ff',
    accessories: {
      books: ['#2f4f86', '#5b7fb8', '#e9eef6', '#40628f'],
      lampShade: '#f3f1ec',
      lampGlow: '#ffcf96',
      vase: '#b9d2ff',
    },
  },
  2: {
    card: '#f2a541',
    backdrop: '#efd9b6',
    room: null,
    ambient: '#f5e7de',
    rim: '#fad5b8',
    accessories: { books: ['#bd8a55', '#eeb277', '#efe6d2', '#cba17d'], lampShade: '#f4e4cf', lampGlow: '#ffcf96', vase: '#f5e4d8' },
  },
  3: {
    card: '#3f8f6b',
    backdrop: '#c6d9cc',
    room: null,
    ambient: '#def5e8',
    rim: '#bbf8d8',
    accessories: { books: ['#55bd8e', '#78eeb7', '#efe6d2', '#88c4a6'], lampShade: '#eae3d0', lampGlow: '#ffcf96', vase: '#d8f5e5' },
  },
  4: {
    card: '#2b59c3',
    backdrop: '#c5cde4',
    room: null,
    ambient: '#dee1f5',
    rim: '#b8c4fa',
    accessories: { books: ['#556cbd', '#7791ee', '#efe6d2', '#7b8bcc'], lampShade: '#e9e1d6', lampGlow: '#ffcf96', vase: '#d8ddf5' },
  },
  5: {
    card: '#9b5de5',
    backdrop: '#dacde9',
    room: null,
    ambient: '#e6def5',
    rim: '#d1b8fa',
    accessories: { books: ['#8355bd', '#aa77ee', '#efe6d2', '#9e85c6'], lampShade: '#ede1d9', lampGlow: '#ffcf96', vase: '#e2d8f5' },
  },
  6: {
    card: '#f15bb5',
    backdrop: '#efc8dc',
    room: null,
    ambient: '#f5dee9',
    rim: '#fab8da',
    accessories: { books: ['#bd5591', '#ee77ba', '#efe6d2', '#c783a7'], lampShade: '#f4e1d5', lampGlow: '#ffcf96', vase: '#f5d8e6' },
  },
  7: {
    card: '#00a6a6',
    backdrop: '#c0dcd9',
    room: null,
    ambient: '#def5f5',
    rim: '#b8fafa',
    accessories: { books: ['#55bdbd', '#77eeee', '#efe6d2', '#76cece'], lampShade: '#e9e4d4', lampGlow: '#ffcf96', vase: '#d8f5f5' },
  },
  8: {
    card: '#7a3e2b',
    backdrop: '#d9c2b6',
    room: null,
    ambient: '#f5e1de',
    rim: '#fac4b8',
    accessories: { books: ['#bd6c55', '#ee9077', '#efe6d2', '#c79083'], lampShade: '#ebe0ce', lampGlow: '#ffcf96', vase: '#f5ddd8' },
  },
  9: {
    card: '#b5c22c',
    backdrop: '#dfe1bf',
    room: null,
    ambient: '#f1f5de',
    rim: '#f2fab8',
    accessories: { books: ['#b2bd55', '#e1ee77', '#efe6d2', '#c2cb7b'], lampShade: '#efe6ce', lampGlow: '#ffcf96', vase: '#f1f5d8' },
  },
  10: {
    card: '#1f2a44',
    backdrop: '#c4c7d0',
    room: null,
    ambient: '#dee3f5',
    rim: '#bfccf6',
    accessories: { books: ['#5f7ab9', '#82a0e9', '#efe6d2', '#8d9ac1'], lampShade: '#e9e0cf', lampGlow: '#ffcf96', vase: '#d8dff5' },
  },
  11: {
    card: '#ff8c61',
    backdrop: '#f3d3c3',
    room: null,
    ambient: '#f5e2de',
    rim: '#fac5b8',
    accessories: { books: ['#bd6f55', '#ee9377', '#efe6d2', '#ce8976'], lampShade: '#f5e3d0', lampGlow: '#ffcf96', vase: '#f5ddd8' },
  },
  12: {
    card: '#6c4675',
    backdrop: '#d6c5d7',
    room: null,
    ambient: '#efdef4',
    rim: '#e8c5f2',
    accessories: { books: ['#a56db2', '#d292e1', '#efe6d2', '#b493bd'], lampShade: '#ebe0d1', lampGlow: '#ffcf96', vase: '#eddaf3' },
  },
};
