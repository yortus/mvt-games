import { canvasTest } from 'v-snap';
import { createRandom } from '@mvtjs/game-kit/random';
import { createLifeModel } from '../../models';
import { LifeView } from '../life-view';

canvasTest('well under way', () => {
    const model = createLifeModel({ random: createRandom({ seed: 1 }), columns: 60, rows: 25 });
    return LifeView({ model, width: 360, height: 150 });
});
