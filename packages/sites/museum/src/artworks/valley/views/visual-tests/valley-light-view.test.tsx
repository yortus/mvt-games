import { pixiTest } from 'v-snap/pixi';
import { createRandom } from '@mvtjs/game-kit/random';
import { createValleyFlightModel } from '../../models';
import { ValleyLightView } from '../valley-light-view';

const SIZE = { width: 344, height: 144 };

pixiTest('from over the river', SIZE, () => ValleyLightView({ flight: createValleyFlightModel({ random: createRandom({ seed: 1 }) }), ...SIZE }));
