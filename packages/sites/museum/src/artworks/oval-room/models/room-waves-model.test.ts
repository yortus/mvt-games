import { describe, expect, it } from 'vitest';
import { advanceTime } from '@mvtjs/pixi';
import { createRoomWavesModel, type RoomWavesModel, SHAPES } from './room-waves-model';

const FOCUS = SHAPES[0].spotOut;

describe('sound in the oval room', () => {
    it('gathers at the other focus from the knock, far more strongly than anywhere else', async () => {
        const elsewhere = [[0, 0], [3, 2], [FOCUS, 1.2], [0, -4]];
        const strengths = await Promise.all([[FOCUS, 0], ...elsewhere].map(([x, y]) => findStrongest(x, y)));
        expect(strengths[0]).toBeGreaterThan(3 * Math.max(...strengths.slice(1)));
    });

    it('dies away between one knock and the next, in every shape of room', async () => {
        for (let i = 0; i < SHAPES.length; i++) {
            const model = createRoomWavesModel();
            model.shapeIndex = i;
            const before = findLoudest(model);
            await advanceTime(9000, model);
            expect(findLoudest(model)).toBeLessThan(before / 10);
        }
    });

    it('is only started inside the room', () => {
        const model = createRoomWavesModel();
        model.knockAt(6.5, 4.5);
        expect(model.knock).toEqual({ x: -FOCUS, y: 0 });
        model.knockAt(1, 2);
        expect(model.knock).toEqual({ x: 1, y: 2 });
    });
});

describe('the ear', () => {
    it('stays inside the room, and goes back to its focus once it has been left alone', async () => {
        const model = createRoomWavesModel();
        model.moveEar(7, 6);
        expect(SHAPES[0].isInside(model.ear.x, model.ear.y)).toBe(true);
        await advanceTime(28000, model);
        expect(Math.hypot(model.ear.x - FOCUS, model.ear.y)).toBeLessThan(0.1);
    });
});

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** How strong the strongest wave is that reaches an ear in the oval after one knock. */
async function findStrongest(x: number, y: number): Promise<number> {
    const model = createRoomWavesModel();
    model.moveEar(x, y);
    let strongest = 0;
    let count = 0;
    await advanceTime(4000, {
        update(deltaMs: number) {
            model.update(deltaMs);
            if (model.arrivalCount === count) return;
            count = model.arrivalCount;
            strongest = Math.max(strongest, model.arrivalStrength);
        },
    });
    return strongest;
}

function findLoudest({ pressures }: RoomWavesModel): number {
    return pressures.reduce((loudest, pressure) => Math.max(loudest, Math.abs(pressure)), 0);
}
