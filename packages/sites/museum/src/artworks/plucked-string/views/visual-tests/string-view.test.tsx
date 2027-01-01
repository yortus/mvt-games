import { pixiTest } from 'v-snap/pixi';
import { createRandom } from '@mvtjs/game-kit/random';
import { advanceTime } from '@mvtjs/pixi';
import { createStringModel } from '../../models';
import { StringView } from '../string-view';

pixiTest('swinging after a pluck near its end', async () => {
    const model = createStringModel({ random: createRandom({ seed: 2 }) });
    model.pull(0.12, -0.9);
    model.pluck();
    await advanceTime(420, model);
    return StringView({ model, width: 720, height: 480 });
});

pixiTest('held, with a finger a third of the way along', () => {
    const model = createStringModel({ random: createRandom({ seed: 2 }) });
    model.fingerIndex = 2;
    model.pull(0.7, 0.8);
    return StringView({ model, width: 720, height: 480 });
});
