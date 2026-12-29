import { canvasTest } from 'v-snap';
import { createRandom } from '@mvtjs/game-kit/random';
import { createOceanModel } from '../../models';
import { OceanView } from '../ocean-view';

canvasTest('with a fresh wind, and the sun low', () => OceanView({ model: createOceanModel({ random: createRandom({ seed: 1 }) }), width: 480, height: 270 }));
