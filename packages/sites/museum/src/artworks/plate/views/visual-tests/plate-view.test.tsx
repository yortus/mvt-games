import { pixiTest } from 'v-snap/pixi';
import { createRandom } from '@mvtjs/game-kit/random';
import { advanceTime } from '@mvtjs/pixi';
import { createPlateModel } from '../../models';
import { PlateView } from '../plate-view';

pixiTest('a finger on the plate, with a line of sand through it', async () => {
    const model = createPlateModel({ random: createRandom({ seed: 2 }) });
    model.noteIndex = 6;
    model.touch(0.3, 0.42);
    await advanceTime(2500, model);
    return PlateView({ model, width: 400, height: 400 });
});
