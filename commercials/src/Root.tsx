import { Composition } from 'remotion';
import { SPOT } from './lib/spot';
import { Royalberry } from './royalberry/Royalberry';

// One composition per channel commercial. All share the SPOT format (see lib/spot.ts).
export const Root = () => (
  <>
    <Composition id="Royalberry" component={Royalberry} {...SPOT} />
  </>
);
