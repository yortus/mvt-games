import { pixiTest } from 'v-snap/pixi';
import { createRandom } from '@mvtjs/game-kit/random';
import { createAuroraModel } from '../../models';
import { AuroraView } from '../aurora-view';

pixiTest('over the lake', () => AuroraView({ model: createAuroraModel({ random: createRandom({ seed: 1 }) }), width: 480, height: 240 }));
