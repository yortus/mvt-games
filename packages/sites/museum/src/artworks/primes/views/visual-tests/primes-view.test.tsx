import { pixiTest } from 'v-snap/pixi';
import { advanceTime } from '@mvtjs/pixi';
import { createPrimesModel } from '../../models';
import { PrimesView } from '../primes-view';

pixiTest('counting, with a prime picked', () => {
    const model = createPrimesModel({ countedMs: 9000 });
    model.pickAt(1, 0);
    return PrimesView({ model, width: 240, height: 260 });
});

pixiTest('all counted, on the way to the round spiral', async () => {
    const model = createPrimesModel({ countedMs: 40_000 });
    const view = PrimesView({ model, width: 240, height: 260 });
    model.spiral = 'round';
    await advanceTime(2500, model, view);
    return view;
});
