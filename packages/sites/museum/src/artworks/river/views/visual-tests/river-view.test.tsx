import { canvasTest } from 'v-snap';
import { createRandom } from '@mvtjs/game-kit/random';
import { createRiverModel } from '../../models';
import { RiverView } from '../river-view';

canvasTest('with some of its past', () => (
    RiverView({ model: createRiverModel({ random: createRandom({ seed: 1 }), valleyLength: 4 / 3, riverWidth: 0.02 }), riverWidth: 0.02, width: 320, height: 240 })
));
