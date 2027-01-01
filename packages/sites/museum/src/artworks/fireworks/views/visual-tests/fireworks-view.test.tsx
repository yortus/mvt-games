import type { Container } from 'pixi.js';
import { pixiTest } from 'v-snap/pixi';
import { createRandom } from '@mvtjs/game-kit/random';
import { advanceTime } from '@mvtjs/pixi';
import { createFireworksModel, SHELL_KINDS } from '../../models';
import { FireworksView } from '../fireworks-view';

pixiTest('a ball, a ring and a willow, and a rocket on its way up', async (): Promise<Container> => {
    const model = createFireworksModel({ random: createRandom({ seed: 1 }) });
    model.launchesPerSecond = 0;
    const view = FireworksView({ model, width: 480, height: 270 });
    for (const [i, kind] of SHELL_KINDS.entries()) {
        model.kind = kind;
        model.launch(0.35 + i * 0.54, 0.3);
        await advanceTime(200, model, view);
    }
    await advanceTime(900, model, view);
    model.launch(1.2, 0.2);
    await advanceTime(600, model, view);
    return view;
});
