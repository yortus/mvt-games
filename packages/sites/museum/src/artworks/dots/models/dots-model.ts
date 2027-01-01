import type { Random } from '@mvtjs/game-kit/random';
import { createCanvasCycle } from '../../shared';
import { DOT_PAINTS } from '../data';
import { lookAtBay } from './bay';

// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

const COLUMNS = 138;
const ROWS = 106;

export const DOT_COUNT = COLUMNS * ROWS;
/** How many touches can be scattering dots at once. */
export const TOUCH_COUNT = 10;

/**
 * An evening bay, in dots of nine paints. Each dot has the paint nearest to
 * the colour that's wanted, and what that gets wrong is passed on to the
 * dots round it, which make up for it. The canvas is 1.5 wide and 1 high.
 */
export interface DotsModel {
    /** Where each dot is, as x and y one after another, in the order that they're painted. */
    readonly places: Float32Array;
    /** Which paint each dot has. */
    readonly paints: Float32Array;
    /** How many are painted so far. A fraction is a dot that is still growing. */
    readonly shownCount: number;
    /** How much of the paint is still there, from 0 to 1. */
    readonly strength: number;
    /** How large the dots are, where 1 is as usual. */
    dotSize: number;
    /** The touches: where each is, and how hard it's pushing the dots away, from 0 to 1. */
    readonly touches: Float32Array;
    /** Scatters the dots round a place. They drift home again. */
    readonly scatter: (x: number, y: number) => void;
    readonly startNew: () => void;
    readonly update: (deltaMs: number) => void;
}

// ---------------------------------------------------------------------------
// Options
// ---------------------------------------------------------------------------

export interface DotsModelOptions {
    readonly random: Random;
}

// ---------------------------------------------------------------------------
// Factory
// ---------------------------------------------------------------------------

export function createDotsModel({ random }: DotsModelOptions): DotsModel {
    const places = new Float32Array(DOT_COUNT * 2);
    const paints = new Float32Array(DOT_COUNT);
    const touches = new Float32Array(TOUCH_COUNT * 3);
    const touchAges = new Float32Array(TOUCH_COUNT).fill(TOUCH_SECONDS);
    let nextTouch = 0;
    let dotSize = 1;
    const cycle = createCanvasCycle({ paintSeconds: 60, restSeconds: 45, startProgress: 0.55, onBlank: plan });
    plan();

    return {
        places,
        paints,
        get shownCount() {
            return DOT_COUNT * cycle.progress;
        },
        get strength() {
            return cycle.strength;
        },
        get dotSize() {
            return dotSize;
        },
        set dotSize(value) {
            dotSize = value;
        },
        touches,

        scatter(x, y) {
            touches[nextTouch * 3] = x;
            touches[nextTouch * 3 + 1] = y;
            touches[nextTouch * 3 + 2] = 0;
            touchAges[nextTouch] = 0;
            nextTouch = (nextTouch + 1) % TOUCH_COUNT;
        },

        startNew: cycle.startNew,

        update(deltaMs) {
            cycle.update(deltaMs);
            for (let i = 0; i < TOUCH_COUNT; i++) {
                const age = Math.min(TOUCH_SECONDS, touchAges[i] + deltaMs / 1000);
                touchAges[i] = age;
                // Out in a moment, and home slowly
                const out = Math.min(1, age / 0.22);
                const left = Math.max(0, 1 - age / TOUCH_SECONDS);
                touches[i * 3 + 2] = out * (2 - out) * left * left * (3 - 2 * left);
            }
        },
    };

    /** Chooses a paint for every dot, and the order that they're painted in. */
    function plan(): void {
        const wanted = new Float32Array(3);
        // What's still owed to the dots of this row and the next
        let owed = new Float32Array((COLUMNS + 2) * 3);
        let owedBelow = new Float32Array((COLUMNS + 2) * 3);
        const dots: { readonly x: number; readonly y: number; readonly paint: number; readonly order: number }[] = [];
        const [spaceX, spaceY] = [1.5 / COLUMNS, 1 / ROWS];
        for (let row = 0; row < ROWS; row++) {
            // Each row runs the other way from the last, so the errors don't all drift to one side
            const way = row % 2 === 0 ? 1 : -1;
            for (let step = 0; step < COLUMNS; step++) {
                const column = way > 0 ? step : COLUMNS - 1 - step;
                const x = (column + (row % 2 === 0 ? 0.25 : 0.75) + random.between(-0.24, 0.24)) * spaceX;
                const y = (row + 0.5 + random.between(-0.24, 0.24)) * spaceY;
                lookAtBay(x, y, wanted);
                const at = (column + 1) * 3;
                for (let each = 0; each < 3; each++) wanted[each] += 0.85 * owed[at + each] + random.between(-0.03, 0.03);
                const paint = findNearestPaint(wanted);
                for (let each = 0; each < 3; each++) {
                    const missed = wanted[each] - PAINT_SHARES[paint * 3 + each];
                    owed[at + way * 3 + each] += missed * 0.44;
                    owedBelow[at + each] += missed * 0.32;
                    owedBelow[at - way * 3 + each] += missed * 0.24;
                }
                dots.push({ x, y, paint, order: paint + random.next() });
            }
            [owed, owedBelow] = [owedBelow, owed];
            owedBelow.fill(0);
        }
        dots.sort((a, b) => a.order - b.order);
        for (let i = 0; i < DOT_COUNT; i++) {
            places[i * 2] = dots[i].x;
            places[i * 2 + 1] = dots[i].y;
            paints[i] = dots[i].paint;
        }
    }
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

const TOUCH_SECONDS = 5;

const PAINT_SHARES = Float32Array.from(DOT_PAINTS.flatMap((paint) => [((paint >> 16) & 255) / 255, ((paint >> 8) & 255) / 255, (paint & 255) / 255]));

function findNearestPaint(wanted: Float32Array): number {
    let nearest = 0;
    let least = Infinity;
    for (let i = 0; i < DOT_PAINTS.length; i++) {
        const red = wanted[0] - PAINT_SHARES[i * 3];
        const green = wanted[1] - PAINT_SHARES[i * 3 + 1];
        const blue = wanted[2] - PAINT_SHARES[i * 3 + 2];
        // An eye notices a wrong green most, and a wrong blue least
        const far = 0.30 * red * red + 0.50 * green * green + 0.20 * blue * blue;
        if (far >= least) continue;
        least = far;
        nearest = i;
    }
    return nearest;
}
