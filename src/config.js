// Central knobs for the piece. Change BACKDROP to recolour the whole studio.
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
