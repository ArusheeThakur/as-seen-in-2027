// Moss Boss: forest greens, moss and mushrooms. A dark botanical sitting room
// with fern wallpaper, green panelling and filtered daylight from a window on the left.
//
// Everything this channel changes lives here. The accessory group is shown
// only while Moss Boss is on, and hidden when switching away.
// Positions are offsets from the slot (scene units), rotations in degrees.

export const MOSSBOSS = {
  name: 'Moss Boss',
  card: '#4f6a3a', // shown only if there's no commercial
  commercial: { src: 'commercials/mossboss.mp4', aspect: 4 / 3 }, // see commercials/src/mossboss
  backdrop: '#2c3a26',
  room: { image: 'rooms/mossboss.jpg', floorLine: 791 / 941, wallZ: -1.7 },

  lighting: {
    ambient: { color: '#e2e6cc', intensity: 0.72 }, // soft, slightly green bounce; low so shapes keep their modelling
    key: { color: '#ffe2b4', intensity: 1.05 }, // filtered daylight from the upper left, like the window
    fill: { color: '#d2dcc0', intensity: 0.8 },
    rim: { color: '#ffbf78', intensity: 1.15 }, // warm amber edge that lifts the green TV off the dark wallpaper
    shadows: 1.15,
    reflections: { color: '#47703c', strength: 0.35 }, // forest green in the enamel, glass and brass
  },

  // TV and console colourway (see CLASSIC_FINISH in config.js for every field).
  finish: {
    body: { color: '#75845A', roughness: 0.38, clearcoat: 0.5, clearcoatRoughness: 0.22, sheen: 0.1, sheenColor: '#e8dcb0' }, // muted moss enamel, satin, warm highlights
    bezel: { color: '#101a12', roughness: 0.52, clearcoat: 0.14, clearcoatRoughness: 0.42 }, // near-black forest green
    metal: { color: '#A3864F', roughness: 0.36, clearcoat: 0.1 }, // aged brushed brass
    panelWood: { color: '#493629', grain: 0.7 }, // rich dark walnut, natural grain
    dial: { face: '#15110c', ink: '#eee2c4' }, // ivory numerals
    pointer: '#eee2c4',
    console: { color: '#3a2417', grain: 0.6 }, // dark warm walnut, restrained grain
  },

  accessories: [
    // A. Woodland planting in a shallow terracotta planter: the hero piece.
    {
      name: 'mossboss-terrarium',
      type: 'terrarium',
      slot: 'top-left',
      position: [-0.16, 0, 0.05],
      rotation: [0, 15, 0],
      scale: 1,
      radius: 0.46,
      jar: false, // open planting, no glass
      planter: { color: '#a65a37', height: 0.26 }, // earthy terracotta, low and rounded
      mushrooms: [
        { x: 0.13, z: 0.12, height: 0.56, cap: 0.17, capColor: '#c27532', lean: -0.08 }, // amber, tallest
        { x: 0.27, z: 0.02, height: 0.38, cap: 0.13, capColor: '#dcbf8a', lean: 0.2 }, // cream
        { x: 0.02, z: 0.22, height: 0.26, cap: 0.1, capColor: '#9c5a26', lean: -0.24 },
      ],
      fern: { x: -0.14, z: -0.08, fronds: 7, length: 1.05 }, // fronds vary in length for an uneven crown
      shadow: { size: [1.25, 1.25], opacity: 0.8 },
    },

    // B. Amber glass mushroom lamp on antique brass (the Royalberry lamp's shape, new glass).
    {
      name: 'mossboss-lamp',
      type: 'mushroom-lamp',
      slot: 'top-right',
      position: [0.2, 0, 0],
      rotation: [0, 0, 0],
      scale: 1.08, // ~1.35 tall (about 43% of the TV body)
      shade: {
        color: '#f0a040',
        attenuationColor: '#a8520c',
        attenuationDistance: 0.5,
        transmission: 0.75,
        roughness: 0.26,
        thickness: 0.25,
        warmth: 0.2, // amber glow through the glass
      },
      brass: { color: '#9a7a40', roughness: 0.3, anisotropy: 0.5 },
      light: { color: '#ffa94d', intensity: 1.15, distance: 3.4 },
      glow: { opacity: 0.4, size: 1.35 },
      halo: { opacity: 0.45, size: 2.0 }, // restrained bloom
      shadow: { size: [0.8, 0.8], opacity: 0.8 },
    },

    // C. Seated ceramic frog in deep moss glaze with a lighter belly.
    {
      name: 'mossboss-frog',
      type: 'ceramic-frog',
      slot: 'shelf-left',
      position: [0.08, 0, 0.15],
      rotation: [0, 18, 0], // turned toward the room's centre
      size: 0.56, // ~0.56 tall: clears the 0.75 shelf
      glaze: { top: '#2f4a25', belly: '#6d8a48', eye: '#3c5a2c', iris: '#b0872c', pupil: '#1c140a' },
      shadow: { size: [0.72, 0.62], opacity: 0.85 },
    },

    // D. Weathered stones with moss growing over them, in a dark ceramic tray.
    {
      name: 'mossboss-stones',
      type: 'moss-stones',
      slot: 'shelf-right',
      position: [0.05, 0, 0.12],
      rotation: [0, -12, 0],
      scale: 1.3,
      stone: ['#4e463d', '#8e8475'], // grey-brown
      stones: [
        { x: -0.1, z: -0.03, size: [0.46, 0.3, 0.36], cover: 0.65, rotate: 20 },
        { x: 0.2, z: 0.08, size: [0.3, 0.2, 0.26], cover: 0.4, rotate: -35 },
        { x: 0.04, z: 0.2, size: [0.18, 0.1, 0.15], cover: 0.15, rotate: 60 },
      ],
      tray: { color: '#2a2622', radius: 0.46 },
      shadow: { size: [1.0, 0.72], opacity: 0.8 }, // in the piece's own units (scaled with it)
    },
  ],
};
