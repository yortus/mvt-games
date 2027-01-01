import { describe, expect, it } from 'vitest';
import { MAX_STEP_MS } from '@mvtjs/game-kit/runner';
import { advanceTime } from '@mvtjs/pixi';
import {
    ARTWORK_PACE, BALCONY_WIDTH, END_LENGTH, FIRST_FLOOR, GALLERIES, HUNG_ARTWORKS, type HungArtwork, LOWER_FLOOR, NORTH, NORTH_END, REACH, SOUTH, SOUTH_END, START, STEP_MS, toFrame, toMuseum, WALK_SPEED, WALKING_STRIDE,
    WEST,
} from '../data';
import { createMuseumModel, type MuseumModel } from './museum-model';

describe('a visitor on the stairs', () => {
    // Round the north end of the atrium, from the doorway in the middle of it
    const foot = END_LENGTH / 2;
    const middle = BALCONY_WIDTH / 2;

    it.each([
        ['west', 0],
        ['east', END_LENGTH],
    ])('climbs the %s flight from the ground floor to the balcony, and comes back down', async (_, top) => {
        const model = createMuseumModel({ start: { ...toMuseum(NORTH_END, foot, middle, { x: 0, z: 0 }), floor: 0, heading: SOUTH } });
        await walkRound(model, foot, top);
        expect(model.visitorFloor).toBeCloseTo(FIRST_FLOOR, 1);
        await walkRound(model, top, foot);
        expect(model.visitorFloor).toBe(0);
    });

    it('walks under a flight where it is high, without climbing onto it, and is kept out of the solid part', async () => {
        const model = createMuseumModel({ start: { ...toMuseum(NORTH_END, END_LENGTH - 1, middle, { x: 0, z: 0 }), floor: 0, heading: NORTH } });
        await walkRound(model, END_LENGTH - 1, END_LENGTH - foot + 3);
        expect(model.visitorFloor).toBe(0);
        const { x: along } = toFrame(NORTH_END, model.visitorX, model.visitorZ, { x: 0, z: 0 });
        expect(along).toBeLessThan(END_LENGTH - 3);
        expect(along).toBeGreaterThan(END_LENGTH - foot + 4);
    });

    it('goes down under the west flight to the lower floor, and comes back up', async () => {
        const model = createMuseumModel({ start: { ...toMuseum(NORTH_END, 0, middle, { x: 0, z: 0 }), floor: 0, heading: NORTH } });
        await walkRound(model, 0, foot + 0.5);
        expect(model.visitorFloor).toBeCloseTo(LOWER_FLOOR, 1);
        await walkRound(model, foot + 0.5, 0.1);
        expect(model.visitorFloor).toBeCloseTo(0, 1);
    });

    it('goes down from the entrance to the lower floor', async () => {
        const model = createMuseumModel({ start: { x: 9.2, z: 14.5, floor: 0, heading: SOUTH } });
        await walk(model, SOUTH, 7.2);
        await walk(model, WEST, 1.9);
        await walk(model, NORTH, 7);
        expect(model.visitorFloor).toBe(LOWER_FLOOR);
    });

    it.each([
        ['walk', false],
        ['sprint', true],
    ])('never falls from the balcony or a flight, whichever way they %s off it', (_, isSprinting) => {
        const fallen: string[] = [];
        const onFlight = (along: number, floor: number) => ({ ...toMuseum(NORTH_END, along, middle, { x: 0, z: 0 }), floor });
        const places = [
            { x: -6.5, z: 0, floor: FIRST_FLOOR }, { x: 6.5, z: -5.5, floor: FIRST_FLOOR },
            { ...toMuseum(SOUTH_END, END_LENGTH / 2, middle, { x: 0, z: 0 }), floor: FIRST_FLOOR }, { ...toMuseum(SOUTH_END, 3, middle, { x: 0, z: 0 }), floor: FIRST_FLOOR },
            onFlight(1.2, FIRST_FLOOR - 0.6), onFlight(END_LENGTH - 4, FIRST_FLOOR - 2),
        ];
        for (const place of places) {
            for (let turn = 0; turn < 8; turn++) {
                const model = createMuseumModel({ start: { ...place, heading: (turn * Math.PI) / 4 } });
                let last = model.visitorFloor;
                model.walking = 'forward';
                model.isSprinting = isSprinting;
                for (let i = 0; i < 55; i++) {
                    model.update(MAX_STEP_MS);
                    // The first step only settles them on the flight
                    if (i > 0 && Math.abs(model.visitorFloor - last) > 0.3) {
                        fallen.push(`from ${place.x.toFixed(1)}, ${place.z.toFixed(1)} on heading ${turn * 45}, from ${last} to ${model.visitorFloor}`);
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
    const hung = findArtwork('mandelbrot');
    const { area, index } = hung;
    const outFrom = (distance: number, across = 0): { x: number; z: number; floor: number } => ({
        x: area.x + area.normalX * distance + area.rightX * across, z: area.z + area.normalZ * distance + area.rightZ * across, floor: 0,
    });
    const nearby = outFrom(1.7);
    const toward = findHeadingToward(hung);

    it('is one the visitor can step up to and back from, only while they look at it from close by', async () => {
        const facingAway = createMuseumModel({ start: { ...nearby, heading: toward + Math.PI } });
        facingAway.stepUp();
        expect(facingAway.mode).toBe('walking');

        const model = createMuseumModel({ start: { ...nearby, heading: toward } });
        model.stepUp();
        await advanceTime(STEP_MS, model);
        expect(model.mode).toBe('viewing');
        expect(model.artworkInView).toBe(hung);

        // Keys held as they view it don't move them
        await walk(model, toward, 1);
        expect(model.visitorX).toBeCloseTo(nearby.x, 5);

        model.stepBack();
        await advanceTime(STEP_MS, model);
        expect(model.mode).toBe('walking');
        expect(model.lean).toBe(0);
    });

    it('can be used only from close in front of it, by a visitor who walks, or by one who views it', async () => {
        const isUsableFrom = (distance: number, across: number): boolean => createMuseumModel({ start: { ...outFrom(distance, across), heading: toward } }).isUsable(index);
        expect(isUsableFrom(1.7, 0)).toBe(true);
        expect(isUsableFrom(1.7, REACH + area.width)).toBe(false);
        // On the far side of its wall
        expect(isUsableFrom(-1, 0)).toBe(false);

        const model = createMuseumModel({ start: { ...nearby, heading: toward } });
        model.stepUp();
        await advanceTime(STEP_MS, model);
        expect(HUNG_ARTWORKS.filter((each) => model.isUsable(each.index))).toEqual([hung]);
    });

    it('leans back smoothly when the visitor changes their mind on the way up', async () => {
        const model = createMuseumModel({ start: { ...nearby, heading: toward } });
        model.stepUp();
        await advanceTime(STEP_MS / 4, model);
        const lean = model.lean;
        model.stepBack();
        expect(model.lean).toBeCloseTo(lean, 5);
    });

    it('runs while the visitor could see it, if there is time for it, and runs alone while they view it', async () => {
        // Along the wall, with the next picture beyond it
        const start = { ...outFrom(2.6, 2.4), heading: toward - 0.7 };
        const countRunning = (model: MuseumModel): number => HUNG_ARTWORKS.filter((each) => model.isRunning(each.index)).length;
        expect(countRunning(createMuseumModel({ start }))).toBeGreaterThan(1);
        const hurried = createMuseumModel({ start, artworkPace: { ...ARTWORK_PACE, budgetMs: 0 } });
        expect(countRunning(hurried)).toBe(1);
        expect(hurried.isRunning(index)).toBe(true);
        // Behind them, and past the top of their view, as they look at their feet
        expect(createMuseumModel({ start: { ...start, heading: toward + Math.PI } }).isRunning(index)).toBe(false);
        const lookingDown = createMuseumModel({ start });
        lookingDown.tiltBy(-1.3);
        lookingDown.update(0);
        expect(lookingDown.isRunning(index)).toBe(false);

        const viewing = createMuseumModel({ start: { ...nearby, heading: toward } });
        viewing.stepUp();
        await advanceTime(STEP_MS, viewing);
        expect(countRunning(viewing)).toBe(1);
    });

    it('runs at the side of a wide view, and not of a narrow one', () => {
        const model = createMuseumModel({ start: { ...outFrom(4), heading: toward + 0.9 } });
        const isRunningAt = (aspect: number): boolean => {
            model.viewAspect = aspect;
            model.update(0);
            return model.isRunning(index);
        };
        expect(isRunningAt(2)).toBe(true);
        expect(isRunningAt(0.5)).toBe(false);
    });

    it('is drawn every frame up close, and less often from far away', () => {
        const [{ from, minFrameMs }] = ARTWORK_PACE.farFrames;
        const measureFrom = (distance: number): number => createMuseumModel({ start: { ...outFrom(distance), heading: toward } }).minFrameMs(index);
        expect(measureFrom(REACH)).toBe(0);
        expect(measureFrom(from + 0.5)).toBe(minFrameMs);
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
            const hung = findArtwork('mandelbrot');
            const { area } = hung;
            const model = createMuseumModel({ start: { x: area.x + area.normalX * 1.7, z: area.z + area.normalZ * 1.7, floor: 0, heading: findHeadingToward(hung) } });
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

describe('what the visitor hears', () => {
    it('is the picture that they looked at last, until they walk away from it', async () => {
        const hung = findArtwork('plate');
        const heading = findHeadingToward(hung);
        const { x, z, normalX, normalZ } = hung.area;
        const model = createMuseumModel({ start: { x: x + 1.6 * normalX, z: z + 1.6 * normalZ, floor: LOWER_FLOOR, heading } });
        expect(model.isHeard(hung.index)).toBe(true);
        model.turnBy(Math.PI);
        model.update(0);
        expect(model.artworkInReach).toBeUndefined();
        expect(model.isHeard(hung.index)).toBe(true);
        await walk(model, heading + Math.PI, 3);
        expect(model.isHeard(hung.index)).toBe(false);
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
        await walk(model, WEST, 40);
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

/** Walks the visitor round the north end of the atrium, half way across the stairs, from one place along its wall to another. */
async function walkRound(model: MuseumModel, from: number, to: number): Promise<void> {
    const steps = 40;
    for (let i = 1; i <= steps; i++) {
        const { x, z } = toMuseum(NORTH_END, from + ((to - from) * i) / steps, BALCONY_WIDTH / 2, { x: 0, z: 0 });
        const distance = Math.min(Math.hypot(x - model.visitorX, z - model.visitorZ), 1);
        await walk(model, Math.atan2(z - model.visitorZ, x - model.visitorX), distance);
    }
}

function findHeadingToward({ area }: HungArtwork): number {
    return Math.atan2(-area.normalZ, -area.normalX);
}

function findArtwork(id: string): HungArtwork {
    const hung = HUNG_ARTWORKS.find(({ artwork }) => artwork.id === id);
    if (hung === undefined) throw new Error(`No artwork is called ${id}`);
    return hung;
}
