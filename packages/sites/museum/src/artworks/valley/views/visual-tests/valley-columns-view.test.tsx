import { pixiTest } from 'v-snap/pixi';
import { createRandom } from '@mvtjs/game-kit/random';
import { createValleyFlightModel } from '../../models';
import { ValleyColumnsView } from '../valley-columns-view';

const SIZE = { width: 320, height: 200 };

pixiTest('from over the river', SIZE, () => ValleyColumnsView({ flight: createValleyFlightModel({ random: createRandom({ seed: 1 }) }), detail: () => 'medium', ...SIZE }));
