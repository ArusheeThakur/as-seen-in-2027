// Royalberry: royal purple and cherry red. A plum-panelled sitting room with
// warm sconce light and late sun from a window on the left.
//
// Everything this channel changes lives here. The accessory group is shown
// only while Royalberry is on, and hidden when switching away.
// Positions are offsets from the slot (scene units), rotations in degrees.

export const ROYALBERRY = {
  name: 'Royalberry',
  card: '#5b2a86', // shown only if the commercial can't play
  commercial: { src: 'commercials/royalberry.mp4', aspect: 4 / 3 }, // made in commercials/ (Remotion)
  backdrop: '#4a1f3d',
  room: { image: 'rooms/royalberry.png', floorLine: 789 / 941, wallZ: -1.7 },

  lighting: {
    ambient: { color: '#c9a3b8', intensity: 0.85 }, // soft plum bounce off the panelling, not a purple wash
    key: { color: '#ffd8b4', intensity: 1 }, // warm sun from the upper left, like the window
    fill: { color: '#e0a8bb', intensity: 1 },
    rim: { color: '#ffb07c', intensity: 1.05 }, // warm sconce light from behind: edges the plum TV off the wall
    shadows: 1.15, // a darker, cosier room than the studio
    reflections: { color: '#b0477e', strength: 0.4 }, // berry in the enamel, glass and metal
  },

  // TV and console colourway (see CLASSIC_FINISH in config.js for every field).
  finish: {
    body: { color: '#572354', roughness: 0.3, clearcoat: 0.82, clearcoatRoughness: 0.14, sheen: 0.25, sheenColor: '#c27bb3' }, // lacquered plum enamel, satin-soft highlights
    bezel: { color: '#1a0b18', roughness: 0.55, clearcoat: 0.12, clearcoatRoughness: 0.45 }, // near-black aubergine, low sheen so it frames the picture
    metal: { color: '#B89B62', roughness: 0.3, clearcoat: 0.15 }, // aged antique brass, softly brushed
    panelWood: { color: '#43241F', grain: 0.8 }, // darker walnut, subtler grain
    dial: { face: '#1c0f1a', ink: '#efe3c8' }, // warm ivory numerals
    pointer: '#efe3c8',
    console: { color: '#3b1e14', grain: 0.75 }, // deep walnut, a step darker than the floor
  },

  accessories: [
    // A. Sculptural cherry-red glass vase with three purple orchids, leaning away from the TV.
    {
      name: 'royalberry-vase',
      type: 'glass-vase',
      slot: 'top-left',
      position: [-0.12, 0, 0.05], // outboard, so the flowers stay clear of the TV
      rotation: [0, 8, 0],
      scale: 1,
      height: 0.95, // vase body; flowers reach ~2.0 (about 65% of the TV body)
      lean: -1,
      glass: {
        color: '#ff6f82', // light passing through
        attenuationColor: '#b3102c', // deep cherry where the glass is thick
        attenuationDistance: 0.6,
        transmission: 1,
        roughness: 0.05,
        thickness: 0.4,
        emissive: '#7a0618',
        emissiveIntensity: 0.15, // keeps the red alive against the dark plum wall
      },
      flowers: {
        count: 3,
        petals: ['#2e0a55', '#6b2bb8', '#a978e0'], // throat, mid, edge
        lip: ['#24063f', '#7d2fb0'],
        column: '#f2e6d6',
        stems: '#6c7040',
        leaves: '#4f5a2f',
      },
      shadow: { size: [0.85, 0.85], opacity: 0.75 },
    },

    // B. Royal-purple glass mushroom lamp on brushed brass, glowing amber.
    {
      name: 'royalberry-lamp',
      type: 'mushroom-lamp',
      slot: 'top-right',
      position: [0.22, 0, 0], // outboard, so the shade stays clear of the TV
      rotation: [0, 0, 0],
      scale: 1, // ~1.25 tall (about 40% of the TV body)
      shade: {
        color: '#7442d0',
        attenuationColor: '#3a0b78',
        attenuationDistance: 0.45,
        transmission: 0.7,
        roughness: 0.3,
        thickness: 0.25,
        warmth: 0.14, // amber glow through the glass
      },
      brass: { color: '#a8772f', roughness: 0.22, anisotropy: 0.5 },
      light: { color: '#ffae5c', intensity: 1.3, distance: 3.6 }, // intensity scales the light, bulb and pool together
      glow: { opacity: 0.45, size: 1.4 }, // kept within the console top
      halo: { opacity: 0.78, size: 2.4 }, // soft warm glow in the air around the shade
      shadow: { size: [0.8, 0.8], opacity: 0.8 },
    },

    // C. Burgundy velvet jewellery box, closed, turned slightly.
    {
      name: 'royalberry-box',
      type: 'jewellery-box',
      slot: 'shelf-left',
      position: [0.05, 0, 0.1],
      rotation: [0, 11, 0],
      size: [0.94, 0.4, 0.6],
      velvet: { color: '#4a0b1c', sheenColor: '#a3405c' },
      gold: { color: '#c9a25a' },
      shadow: { size: [1.2, 0.86], opacity: 0.8 },
    },

    // D. Glazed ceramic cherries with antique-brass stems on a plum tray.
    {
      name: 'royalberry-cherries',
      type: 'cherry-sculpture',
      slot: 'shelf-right',
      position: [0.2, 0, 0.15],
      rotation: [0, -18, 0],
      scale: 1.22,
      knot: 0.42, // stems meet lower, so the larger piece still clears the shelf above
      cherries: ['#b3122e', '#9e0d27', '#c21c37'],
      tray: '#3b1531',
      brass: { color: '#9c7332' },
      shadow: { size: [0.75, 0.6], opacity: 0.75 },
    },
  ],
};
