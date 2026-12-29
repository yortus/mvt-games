import { canvasTest } from 'v-snap';
import { createRandom } from '@mvtjs/game-kit/random';
import { createTwoPensModel } from '../../models';
import { TwoPensView } from '../two-pens-view';

canvasTest('two pens, half way through a drawing', () => {
    const model = createTwoPensModel({ random: createRandom({ seed: 1 }), swungMs: 24_000 });
    return TwoPensView({ model, width: 240, height: 240 });
});
