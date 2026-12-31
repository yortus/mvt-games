import { pixiTest } from 'v-snap/pixi';
import { createRandom } from '@mvtjs/game-kit/random';
import { createScopeModel } from '../../models';
import { ScopeView } from '../scope-view';

pixiTest('three notes to four', () => {
    const model = createScopeModel({ random: createRandom({ seed: 1 }) });
    model.across = 3;
    model.up = 4;
    return ScopeView({ model, width: 300, height: 300 });
});
