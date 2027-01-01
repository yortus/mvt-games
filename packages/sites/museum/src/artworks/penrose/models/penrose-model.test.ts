import { expect, it } from 'vitest';
import { advanceTime } from '@mvtjs/pixi';
import { createRandom } from '@mvtjs/game-kit/random';
import { createPenroseModel, SYMMETRIES } from './penrose-model';

it('finishes one change before it starts the next that the visitor chooses', async () => {
    const model = createPenroseModel({ random: createRandom({ seed: 1 }), radius: 6 });
    model.symmetry = SYMMETRIES[1];
    await advanceTime(1000, model);
    const { version } = model;
    model.symmetry = SYMMETRIES[3];
    await advanceTime(1000, model);
    expect(model.symmetry).toBe(SYMMETRIES[3]);
    expect(model.version).toBe(version);
    await advanceTime(10_000, model);
    expect(model.version).toBe(version + 1);
    expect(model.spread).toBe(1);
});
