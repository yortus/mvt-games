import { pixiTest } from 'v-snap/pixi';
import { createRandom } from '@mvtjs/game-kit/random';
import { advanceTime } from '@mvtjs/pixi';
import { createSpiralsModel, FEWEST_KINDS, MOST_KINDS } from '../../models';
import { SpiralsView } from '../spirals-view';

pixiTest.each([{ kindCount: FEWEST_KINDS }, { kindCount: MOST_KINDS }])('$kindCount kinds', async ({ kindCount }) => {
    const model = createSpiralsModel({ random: createRandom({ seed: 1 }), columns: 70, rows: 65 });
    model.kindCount = kindCount;
    await advanceTime(6000, model);
    return SpiralsView({ model, width: 280, height: 260 });
});
