import { pixiTest } from 'v-snap/pixi';
import { advanceTime } from '@mvtjs/pixi';
import { createRandom } from '@mvtjs/game-kit/random';
import { createPendulumsModel } from '../../models';
import { PendulumsView } from '../pendulums-view';

// Spread wide, so they part soon after they're let go
pixiTest('parting', async () => {
    const model = createPendulumsModel({ random: createRandom({ seed: 1 }) });
    model.spread = 0.3;
    const view = PendulumsView({ model, width: 320, height: 240 });
    await advanceTime(1500, model, view);
    return view;
});
