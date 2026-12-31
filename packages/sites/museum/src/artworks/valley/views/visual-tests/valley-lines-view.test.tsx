import { pixiTest } from 'v-snap/pixi';
import { createRandom } from '@mvtjs/game-kit/random';
import { createValleyFlightModel } from '../../models';
import { ValleyLinesView } from '../valley-lines-view';

const SIZE = { width: 320, height: 240 };

pixiTest('from over the river', SIZE, () => ValleyLinesView({ flight: createValleyFlightModel({ random: createRandom({ seed: 1 }) }), detail: () => 'medium', ...SIZE }));
