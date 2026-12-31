import { pixiTest } from 'v-snap/pixi';
import { createRandom } from '@mvtjs/game-kit/random';
import { createValleyFlightModel } from '../../models';
import { ValleyFlatView } from '../valley-flat-view';

const SIZE = { width: 320, height: 240 };

pixiTest('from over the river', SIZE, () => ValleyFlatView({ flight: createValleyFlightModel({ random: createRandom({ seed: 1 }) }), detail: () => 'medium', ...SIZE }));
