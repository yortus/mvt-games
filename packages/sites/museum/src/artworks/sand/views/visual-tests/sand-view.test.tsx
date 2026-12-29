import { canvasTest } from 'v-snap';
import { createRandom } from '@mvtjs/game-kit/random';
import { advanceTime } from '@mvtjs/pixi';
import { createSandModel } from '../../models';
import { SandView } from '../sand-view';

canvasTest('running through', async () => {
    const model = createSandModel({ random: createRandom({ seed: 1 }), columns: 70, rows: 80 });
    await advanceTime(1600, model);
    return SandView({ model, width: 270, height: 300 });
});

canvasTest('being turned over', async () => {
    const model = createSandModel({ random: createRandom({ seed: 1 }), columns: 70, rows: 80 });
    model.turnOver();
    await advanceTime(600, model);
    return SandView({ model, width: 270, height: 300 });
});
