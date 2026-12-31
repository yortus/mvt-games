import { pixiTest } from 'v-snap/pixi';
import { createRandom } from '@mvtjs/game-kit/random';
import { advanceTime } from '@mvtjs/pixi';
import { createLockModel, type LockModel } from '../../models';
import { LockView } from '../lock-view';

pixiTest('a key that does not fit, with the pins that stop it in red', async () => {
    const model = createLock();
    const view = LockView({ model, width: 1100, height: 740 });
    await advanceTime(2600, model, view);
    return view;
});

pixiTest('the key that fits, turned part of the way', async () => {
    const model = createLock();
    const view = LockView({ model, width: 1100, height: 740 });
    for (let i = 0; i < model.keys.length && !model.isOpen; i++) {
        model.tryKey(i);
        await advanceTime(4600, model);
    }
    // On its way back
    model.turnKey();
    await advanceTime(350, model, view);
    return view;
});

function createLock(): LockModel {
    return createLockModel({ random: createRandom({ seed: 3 }) });
}
