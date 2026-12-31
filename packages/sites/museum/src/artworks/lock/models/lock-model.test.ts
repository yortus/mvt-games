import { describe, expect, it } from 'vitest';
import { createRandom } from '@mvtjs/game-kit/random';
import { advanceTime } from '@mvtjs/pixi';
import { createLockModel, FULLY_IN, KEY_COUNT, type LockModel } from './lock-model';

/** Long enough for one key to come out, and another to go in and be tried. */
const TRY_MS = 6000;

describe('the lock', () => {
    it('opens for just one of its keys, whichever ticket the visitor has', async () => {
        const counts: number[] = [];
        for (let seed = 1; seed <= 12; seed++) {
            const lock = createLockModel({ random: createRandom({ seed }) });
            let opened = 0;
            for (let i = 0; i < KEY_COUNT; i++) if (await tryKey(lock, i)) opened++;
            counts.push(opened);
        }
        expect(new Set(counts)).toEqual(new Set([1]));
    });

    it('stops the barrel while any pin is across its edge', async () => {
        const lock = await createOpenLock();
        lock.turnKey();
        await advanceTime(TRY_MS, lock);
        lock.takeKey();
        lock.slideKeyTo(FULLY_IN - 0.5);
        await advanceTime(500, lock);
        lock.letGo();
        expect(lock.keyIn).toBeLessThan(FULLY_IN);
        expect(lock.pinHeights.every((_, pin) => lock.isLevelAt(pin))).toBe(false);
        expect(lock.isOpen).toBe(false);
    });

    it('keeps hold of the key until the barrel has turned back', async () => {
        const lock = await createOpenLock();
        lock.takeKey();
        lock.slideKeyTo(0);
        await advanceTime(16, lock);
        expect(lock.keyIn).toBe(FULLY_IN);
        await advanceTime(TRY_MS, lock);
        expect(lock.keyIn).toBe(0);
    });
});

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

async function tryKey(lock: LockModel, index: number): Promise<boolean> {
    lock.tryKey(index);
    await advanceTime(TRY_MS, lock);
    return lock.isOpen;
}

async function createOpenLock(): Promise<LockModel> {
    const lock = createLockModel({ random: createRandom({ seed: 2 }) });
    for (let i = 0; i < KEY_COUNT; i++) if (await tryKey(lock, i)) return lock;
    throw new Error('No key fits.');
}
