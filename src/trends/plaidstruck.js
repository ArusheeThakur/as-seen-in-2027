// Plaidstruck: bold tartan and madras. A sunlit country-club sitting room with
// tartan wallpaper, cream panelling and afternoon sun from a window on the left.
//
// Everything this channel changes lives here. The accessory group is shown
// only while Plaidstruck is on, and hidden when switching away.
// Positions are offsets from the slot (scene units), rotations in degrees.

// Woven checks for the props, as [colour, thread count] (mirrored at each end).
// Teal and mustard with cream and a restrained red: the lamp shade.
const TEAL_TARTAN = [
  ['#1f6b63', 22],
  ['#e2a93a', 4],
  ['#1f6b63', 6],
  ['#f1e6cb', 2],
  ['#14403b', 14],
  ['#c53d30', 2],
  ['#14403b', 14],
  ['#e2a93a', 10],
];
// Red and navy with cream and mustard: the folded throw.
const RED_NAVY_TARTAN = [
  ['#b8282a', 26],
  ['#1c2645', 4],
  ['#b8282a', 6],
  ['#1c2645', 16],
  ['#f0e4c8', 2],
  ['#1c2645', 16],
  ['#e2a93a', 3],
  ['#b8282a', 12],
];

export const PLAIDSTRUCK = {
  name: 'Plaidstruck',
  card: '#246D65', // shown only if the commercial can't play
  commercial: { src: 'commercials/plaidstruck.mp4', aspect: 4 / 3 }, // made in commercials/ (Remotion)
  backdrop: '#e9d9b4',
  room: { image: 'rooms/plaidstruck.jpg', floorLine: 790 / 941, wallZ: -1.7 },

  lighting: {
    ambient: { color: '#fff0d6', intensity: 0.9 }, // warm cream bounce off the panelling, kept below 1 so the props keep their shape
    key: { color: '#ffdcaa', intensity: 1.15 }, // honey afternoon sun from the upper left, like the window
    fill: { color: '#ffe6c8', intensity: 0.85 },
    rim: { color: '#ffc98a', intensity: 1.1 }, // warm edge that lifts the buttercream TV off the cream panelling
    shadows: 1.05,
    reflections: { color: '#e0a052', strength: 0.3 }, // honey in the enamel and brass
  },

  // TV and console colourway (see CLASSIC_FINISH in config.js for every field).
  finish: {
    body: { color: '#EFE0B8', roughness: 0.36, clearcoat: 0.55, clearcoatRoughness: 0.24, sheen: 0.2, sheenColor: '#fff3d4' }, // buttercream appliance enamel, satin
    bezel: { color: '#0f201e', roughness: 0.5, clearcoat: 0.15, clearcoatRoughness: 0.4 }, // near-black teal, frames the picture
    metal: { color: '#B89B62', roughness: 0.3, clearcoat: 0.15 }, // warm brushed antique brass
    panelWood: { color: '#246D65', grain: 0.18 }, // deep teal lacquer with a whisper of texture
    dial: { face: '#10221f', ink: '#f1e6cb' }, // ivory numerals on dark teal
    pointer: '#f1e6cb',
    console: { color: '#6a3f24', grain: 0.6 }, // medium walnut, lighter than Royalberry, calmer grain
  },

  accessories: [
    // A. Table lamp: a tapered teal-and-mustard tartan shade on brushed brass, lit from inside.
    //    A finer check than the wallpaper's, so the two don't fight.
    {
      name: 'plaidstruck-lamp',
      type: 'fabric-lamp',
      slot: 'top-left',
      position: [-0.2, 0, 0.05], // outboard, so the shade stays clear of the TV
      rotation: [0, 0, 0],
      scale: 1,
      height: 1.55, // about 50% of the TV body
      shade: {
        sett: TEAL_TARTAN,
        tile: 0.2, // scene units per repeat of the check
        bottom: 0.48,
        top: 0.32,
        depth: 0.6,
        glow: 0.3, // light through the cloth; kept low in a daylit room
        lining: '#fff2d8',
        binding: '#14403b',
      },
      brass: { color: '#a8823f', roughness: 0.26 }, // a shade deeper than the TV's: brushed brass reads paler
      light: { color: '#ffc27a', intensity: 0.8, distance: 2.6 },
      pool: { opacity: 0.28, size: 1.25 },
      shadow: { size: [0.8, 0.8], opacity: 0.75 },
    },

    // B. Miniature croquet set: mallet at a diagonal on a walnut plinth, three striped balls.
    {
      name: 'plaidstruck-croquet',
      type: 'croquet-set',
      slot: 'top-right',
      position: [0.1, 0, 0.1],
      rotation: [0, -22, 0], // turned so the mallet head's bands catch the light
      scale: 1.45, // the plinth just fits the cabinet top
      length: 1.15,
      angle: 36,
      turn: -28, // the mallet turns further than the plinth, so its painted bands face the room
      wood: { base: '#4e2b1a', mallet: '#b9824c', handle: '#c99560' },
      bands: ['#c53d30', '#e2a93a', '#1f6b63'],
      grip: '#1c2645',
      balls: ['#c53d30', '#1f6b63', '#e2a93a'], // tomato red, teal, mustard
      ballBand: '#f1e6cb',
      brass: { color: '#B89B62' },
      shadow: { size: [1.15, 0.65], opacity: 0.7 }, // in the piece's own units (scaled with it)
    },

    // C. Folded red-and-navy tartan throw with cream and mustard stripes.
    {
      name: 'plaidstruck-throw',
      type: 'folded-textile',
      slot: 'shelf-left',
      position: [0.05, 0, 0.12],
      rotation: [0, 7, 0],
      size: [1.0, 0.68],
      layers: 3,
      fold: 0.105,
      sett: RED_NAVY_TARTAN,
      tile: 0.36,
      shadow: { size: [1.15, 0.85], opacity: 0.8 },
    },

    // D. 1960s twin-bell alarm clock in deep teal enamel; shows local time, second hand ticks.
    {
      name: 'plaidstruck-clock',
      type: 'alarm-clock',
      slot: 'shelf-right',
      position: [0.1, 0, 0.2],
      rotation: [0, -16, 0],
      scale: 1,
      radius: 0.26, // ~0.65 tall: clears the 0.75 shelf
      case: '#1f6b63',
      face: { face: '#f4ead2', ink: '#1c2645', accent: '#c53d30' },
      hands: '#1c2645',
      second: '#c53d30',
      brass: { color: '#B89B62' },
      shadow: { size: [0.62, 0.4], opacity: 0.8 },
    },
  ],
};
