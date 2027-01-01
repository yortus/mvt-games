import type { Container } from 'pixi.js';
import { pixiTest } from 'v-snap/pixi';
import { createRandom } from '@mvtjs/game-kit/random';
import { advanceTime } from '@mvtjs/pixi';
import { createBrushworkModel } from '../../models';
import { BrushworkView } from '../brushwork-view';

pixiTest('half painted, with a stroke of the visitor\'s own', async (): Promise<Container> => {
    const model = createBrushworkModel({ random: createRandom({ seed: 1 }) });
    await advanceTime(12_000, model);
    for (let i = 0; i < 9; i++) model.paint(0.15 + 0.08 * i, 0.5, 0.23 + 0.08 * i, 0.5);
    return BrushworkView({ model, width: 310, height: 350 });
});
