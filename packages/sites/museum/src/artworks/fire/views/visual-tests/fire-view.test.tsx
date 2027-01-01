import { createRandom } from '@mvtjs/game-kit/random';
import { pixiTest } from 'v-snap/pixi';
import { createFireModel } from '../../models';
import { FireView } from '../fire-view';

pixiTest('burning, with a patch of the trees alight', () => {
    const model = createFireModel({ random: createRandom({ seed: 5 }) });
    model.ignite(130, 60);
    model.update(900);
    return FireView({ model, width: 480, height: 384 });
});
