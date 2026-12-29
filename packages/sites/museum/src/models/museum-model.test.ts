import { describe, expect, it } from 'vitest';
import { MAX_STEP_MS } from '@mvtjs/game-kit/runner';
import { advanceTime } from '@mvtjs/pixi';
import { EAST, FIRST_FLOOR, GALLERIES, HUNG_ARTWORKS, type HungArtwork, LANDING, NORTH, REACH, SOUTH, START, STEP_MS, WALK_SPEED, WALKING_STRIDE, WEST } from '../data';
import { createMuseumModel, type MuseumModel } from './museum-model';

describe('a visitor on the stairs', () => {
    it('climbs from the entrance to the landing, and a flight back to the balcony', async () => {
        const model = createMuseumModel();
        await walk(model, NORTH, START.z + 6.5);
        expect(model.visitorFloor).toBeCloseTo(LANDING, 5);
        await walk(model, WEST, 3.7);
        expect(model.visitorFloor).toBeCloseTo(LANDING, 5);
        await walk(model, SOUTH, 7);
        expect(model.visitorFloor).toBeCloseTo(FIRST_FLOOR, 5);
    });

    it('walks under the landing, without climbing onto it', async () => {
        const model = createMuseumModel({ start: { x: -3.7, z: -5, floor: 0, heading: NORTH } });
        await walk(model, NORTH, 3.5);
        await walk(model, EAST, 3.7);
        expect(model.visitorFloor).toBe(0);
    });

    it('is kept out of the solid stairs, from beside them and from behind', async () => {
        const beside = createMuseumModel({ start: { x: -3.7, z: -3.5, floor: 0, heading: EAST } });
        await walk(beside, EAST, 3);
        expect(beside.visitorX).toBeLessThan(-2);
        const behind = createMuseumModel({ start: { x: 0, z: -8, floor: 0, heading: SOUTH } });
        await walk(behind, SOUTH, 4);
        expect(behind.visitorZ).toBeLessThan(-6);
    });

    it.each([
        ['walk', false],
        ['sprint', true],
    ])('never falls from the balcony, the landing or a flight, whichever way they %s off it', (_, isSprinting) => {
        const fallen: string[] = [];
        const places = [
            { x: -6.5, z: 4, floor: FIRST_FLOOR }, { x: 6.5, z: -8, floor: FIRST_FLOOR }, { x: 0, z: 8.5, floor: FIRST_FLOOR },
            { x: 3.7, z: 0.5, floor: FIRST_FLOOR }, { x: 3.5, z: -8, floor: LANDING }, { x: -3.7, z: -3.55, floor: 3.75 },
        ];
        for (const place of places) {
            for (let turn = 0; turn < 8; turn++) {
                const model = createMuseumModel({ start: { ...place, heading: (turn * Math.PI) / 4 } });
                let last = model.visitorFloor;
                model.walking = 'forward';
                model.isSprinting = isSprinting;
                for (let i = 0; i < 200; i++) {
                    model.update(MAX_STEP_MS);
                    if (Math.abs(model.visitorFloor - last) > 0.2) {
                        fallen.push(`from ${place.x}, ${place.z} on heading ${turn * 45}`);
                        break;
                    }
                    last = model.visitorFloor;
                }
            }
        }
        expect(fallen).toEqual([]);
    });
});

describe('an artwork', () => {
    // The one that's straight ahead as the visitor comes into the gallery, which faces north
    const hung = findArtwork('mandelbrot');
    const { area, index } = hung;
    const nearby = { x: area.x, z: area.z - 1.7, floor: 0 };

    it('is one the visitor can step up to and back from, only while they look at it from close by', async () => {
        const facingAway = createMuseumModel({ start: { ...nearby, heading: NORTH } });
        facingAway.stepUp();
        expect(facingAway.mode).toBe('walking');

        const model = createMuseumModel({ start: { ...nearby, heading: SOUTH } });
        model.stepUp();
        await advanceTime(STEP_MS, model);
        expect(model.mode).toBe('viewing');
        expect(model.artworkInView).toBe(hung);

        // Keys held as they view it don't move them
        await walk(model, SOUTH, 1);
        expect(model.visitorZ).toBe(nearby.z);

        model.stepBack();
        await advanceTime(STEP_MS, model);
        expect(model.mode).toBe('walking');
        expect(model.lean).toBe(0);
    });

    it('can be used only from close in front of it, by a visitor who walks, or by one who views it', async () => {
        const isUsableFrom = (x: number, z: number): boolean => createMuseumModel({ start: { x, z, floor: 0, heading: SOUTH } }).isUsable(index);
        expect(isUsableFrom(nearby.x, nearby.z)).toBe(true);
        expect(isUsableFrom(nearby.x + REACH + area.width, nearby.z)).toBe(false);
        // On the far side of its wall
        expect(isUsableFrom(area.x, area.z + 1)).toBe(false);

        const model = createMuseumModel({ start: { ...nearby, heading: SOUTH } });
        model.stepUp();
        await advanceTime(STEP_MS, model);
        expect(HUNG_ARTWORKS.filter((each) => model.isUsable(each.index))).toEqual([hung]);
    });

    it('leans back smoothly when the visitor changes their mind on the way up', async () => {
        const model = createMuseumModel({ start: { ...nearby, heading: SOUTH } });
        model.stepUp();
        await advanceTime(STEP_MS / 4, model);
        const lean = model.lean;
        model.stepBack();
        expect(model.lean).toBeCloseTo(lean, 5);
    });

    it('runs while the visitor could see it, if there is time for it, and runs alone while they view it', async () => {
        const start = { x: area.x + 2, z: area.z - 1.7, floor: 0, heading: WEST };
        const countRunning = (model: MuseumModel): number => HUNG_ARTWORKS.filter((each) => model.isRunning(each.index)).length;
        expect(countRunning(createMuseumModel({ start }))).toBeGreaterThan(1);
        const hurried = createMuseumModel({ start, artworkBudgetMs: 0 });
        expect(countRunning(hurried)).toBe(1);
        expect(hurried.isRunning(index)).toBe(true);
        // Behind them
        expect(createMuseumModel({ start: { ...start, heading: EAST } }).isRunning(index)).toBe(false);

        const viewing = createMuseumModel({ start: { ...nearby, heading: SOUTH } });
        viewing.stepUp();
        await advanceTime(STEP_MS, viewing);
        expect(countRunning(viewing)).toBe(1);
    });
});

describe('a visit', () => {
    it('keeps the museum as it is for the first ticket, and moves to another museum with each one after', () => {
        const model = createMuseumModel();
        const { ticket } = model;
        model.buyTicket();
        expect(model.ticket).toBe(ticket);
        for (let i = 0; i < 50; i++) {
            const last = model.ticket;
            model.buyTicket();
            expect(model.ticket).not.toBe(last);
        }
    });

    it('goes straight to every gallery, from a closer look or from anywhere else', async () => {
        for (const { arrival } of GALLERIES) {
            const { area } = findArtwork('mandelbrot');
            const model = createMuseumModel({ start: { x: area.x, z: area.z - 1.7, floor: 0, heading: SOUTH } });
            model.stepUp();
            await advanceTime(STEP_MS, model);
            model.goTo(arrival);
            expect(model.mode).toBe('walking');
            // Clear of every wall and bench, on the right floor
            await walk(model, arrival.heading, 0.1);
            expect(model.visitorFloor).toBeCloseTo(arrival.floor, 5);
            expect(Math.hypot(model.visitorX - arrival.x, model.visitorZ - arrival.z)).toBeCloseTo(0.1, 2);
        }
    });
});

describe('the visitor\'s footsteps', () => {
    it('come once a stride, on whatever the floor is made of', async () => {
        const model = createMuseumModel({ start: { ...START, heading: NORTH } });
        await walk(model, NORTH, 10 * WALKING_STRIDE);
        expect(model.footstepCount).toBe(10);
        expect(model.footstepFloor).toBe('stone');

        const upstairs = createMuseumModel({ start: GALLERIES[3].arrival });
        await walk(upstairs, GALLERIES[3].arrival.heading, WALKING_STRIDE);
        expect(upstairs.footstepFloor).toBe('oak');
    });

    it('stop as something stops the visitor, though they still try to walk', async () => {
        const model = createMuseumModel();
        await walk(model, WEST, 20);
        const { footstepCount } = model;
        await walk(model, WEST, 20);
        expect(model.footstepCount).toBe(footstepCount);
    });

    it('leave out the way that the map takes the visitor', () => {
        const model = createMuseumModel();
        for (const { arrival } of GALLERIES) {
            model.goTo(arrival);
            model.update(MAX_STEP_MS);
        }
        expect(model.footstepCount).toBe(0);
    });
});

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** Turns the visitor to `heading`, and walks them `distance` metres. */
async function walk(model: MuseumModel, heading: number, distance: number): Promise<void> {
    model.turnBy(heading - model.visitorHeading);
    model.walking = 'forward';
    await advanceTime((distance / WALK_SPEED) * 1000, model);
    model.walking = 'none';
}

function findArtwork(id: string): HungArtwork {
    const hung = HUNG_ARTWORKS.find(({ artwork }) => artwork.id === id);
    if (hung === undefined) throw new Error(`No artwork is called ${id}`);
    return hung;
}
