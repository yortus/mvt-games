import type { Container } from 'pixi.js';
import { pixiTest } from 'v-snap/pixi';
import { createRandom } from '@mvtjs/game-kit/random';
import { advanceTime } from '@mvtjs/pixi';
import { createMarblingModel } from '../../models';
import { MarblingView } from '../marbling-view';

pixiTest('combed up, down and across, with a line drawn through it', async (): Promise<Container> => {
    const model = createMarblingModel({ random: createRandom({ seed: 1 }) });
    await advanceTime(24_000, model);
    model.putIn(0.2, 0.8);
    model.moveTo(0.45, 0.55);
    return MarblingView({ model, width: 300, height: 300 });
});
