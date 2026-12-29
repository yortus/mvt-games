import { expect, it } from 'vitest';
import { createTapOrHoldViewModel, TAP_MS } from './tap-or-hold-view-model';

it('reports a tap only for a short hold that the visitor did nothing with', () => {
    let tapCount = 0;
    const key = createTapOrHoldViewModel({
        onTapped: () => { tapCount++; },
    });
    const hold = (ms: number, isUsed: boolean): void => {
        key.setHeld(true);
        if (isUsed) key.use();
        key.update(ms);
        key.setHeld(false);
    };
    hold(TAP_MS + 1, false);
    hold(TAP_MS / 2, true);
    expect(tapCount).toBe(0);
    // Neither of those holds counts against this one
    hold(TAP_MS / 2, false);
    expect(tapCount).toBe(1);
});
