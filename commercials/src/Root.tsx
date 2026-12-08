import { Composition } from 'remotion';
import { SPOT } from './lib/spot';
import { Royalberry } from './royalberry/Royalberry';
import { Plaidstruck } from './plaidstruck/Plaidstruck';
import { MossBoss } from './mossboss/MossBoss';

// One composition per channel commercial. All share the SPOT format (see lib/spot.ts).
export const Root = () => (
  <>
    <Composition id="Royalberry" component={Royalberry} {...SPOT} />
    <Composition id="Plaidstruck" component={Plaidstruck} {...SPOT} />
    <Composition id="MossBoss" component={MossBoss} {...SPOT} />
  </>
);
