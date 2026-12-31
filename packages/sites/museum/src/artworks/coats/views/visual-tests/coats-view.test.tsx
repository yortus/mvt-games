import { pixiTest } from 'v-snap/pixi';
import { createRandom } from '@mvtjs/game-kit/random';
import { advanceTime } from '@mvtjs/pixi';
import { COATS_TO_CHOOSE, createCoatsModel } from '../../models';
import { CoatsView } from '../coats-view';

pixiTest.each(COATS_TO_CHOOSE.map(({ name }, index) => ({ name, index })))('$name', async ({ index }) => {
    const model = createCoatsModel({ random: createRandom({ seed: 1 }), columns: 60, rows: 64 });
    const view = CoatsView({ model, width: 260, height: 280 });
    model.coatIndex = index;
    await advanceTime(5000, model, view);
    return view;
});
