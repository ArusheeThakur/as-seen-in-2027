// Shared format for every Channel 27 commercial.
// 4:3 master. The TV's tube is a little wider (about 1.43:1), so on the TV the
// picture is cover-cropped by ~3.4% top and bottom. Keep anything important in
// the central 80% (SAFE) to clear that crop and the CRT curvature.
export const SPOT = {
  width: 1440,
  height: 1080,
  fps: 30,
  durationInFrames: 300, // exactly 10 s, end card included
} as const;

export const SAFE = {
  left: SPOT.width * 0.1,
  right: SPOT.width * 0.9,
  top: SPOT.height * 0.1,
  bottom: SPOT.height * 0.9,
};

/** Seconds to frames. */
export const s = (seconds: number) => Math.round(seconds * SPOT.fps);
