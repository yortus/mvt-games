import type { Random } from '@mvtjs/game-kit/random';

// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

/** How many times the tree forks from its trunk to its twigs. */
const FORKS = 9;
export const BRANCH_COUNT = 2 ** (FORKS + 1) - 1;
/** Two leaves on every branch of the last two sizes. */
const FIRST_LEAFY_BRANCH = 2 ** (FORKS - 1) - 1;
export const LEAF_COUNT = 2 * (BRANCH_COUNT - FIRST_LEAFY_BRANCH);

/**
 * A tree through a year. It grows from the ground in spring, a branch at a
 * time, and comes into leaf. In autumn its leaves turn and fall. At the end
 * of winter it fades, and another grows in its place. Every branch forks in
 * two by the same rule, which is a little different for each tree.
 *
 * Lengths are in units of the finished tree's height, with y up from the
 * foot of the trunk. Everything is worked out from the time of year, so the
 * visitor can move the year to and fro.
 */
export interface TreeModel {
    /** Each branch's two ends, as x and y twice over. The trunk is first, and a branch comes after the one it grows from. */
    readonly branches: Float32Array;
    /** How thick each branch is where it starts. */
    readonly thicknesses: Float32Array;
    /** Each leaf's place, the way it points in radians, and its size from 0 to 1, one after another. */
    readonly leaves: Float32Array;
    /** How far each leaf has turned for autumn, from 0 for a new leaf to 1. */
    readonly turns: Float32Array;
    /** How much of the tree is there, from 1 down to 0 as it fades at the end of winter. */
    readonly presence: number;
    /** How far through the year it is, from 0 at the start of spring to just under 1. */
    yearProgress: number;
    /** How hard the wind blows, where 1 is a breeze. */
    wind: number;
    /** Grows another tree now, from the start of spring. */
    readonly plantAnother: () => void;
    readonly update: (deltaMs: number) => void;
}

// ---------------------------------------------------------------------------
// Options
// ---------------------------------------------------------------------------

export interface TreeModelOptions {
    readonly random: Random;
    /** How far through the year it starts. Defaults to 0.16, with the tree nearly grown. */
    readonly yearProgress?: number;
}

// ---------------------------------------------------------------------------
// Factory
// ---------------------------------------------------------------------------

export function createTreeModel({ random, yearProgress: startProgress = 0.16 }: TreeModelOptions): TreeModel {
    const branches = new Float32Array(BRANCH_COUNT * 4);
    const thicknesses = new Float32Array(BRANCH_COUNT);
    const leaves = new Float32Array(LEAF_COUNT * 4);
    const turns = new Float32Array(LEAF_COUNT);
    // How each branch grows from the one before it: the angle between them, its full length, and when it starts
    const forkAngles = new Float32Array(BRANCH_COUNT);
    const lengths = new Float32Array(BRANCH_COUNT);
    const starts = new Float32Array(BRANCH_COUNT);
    // Where each branch points now
    const angles = new Float32Array(BRANCH_COUNT);
    // When each leaf lets go, how it flutters as it falls, and how far in front of the trunk it comes to rest
    const falls = new Float32Array(LEAF_COUNT);
    const flutters = new Float32Array(LEAF_COUNT);
    const restHeights = new Float32Array(LEAF_COUNT);
    let yearMs = startProgress * YEAR_MS;
    let gustMs = 0;
    plant();

    const model: TreeModel = {
        branches,
        thicknesses,
        leaves,
        turns,
        get presence() {
            return Math.min(1, (YEAR_MS - yearMs) / FADE_MS);
        },
        get yearProgress() {
            return yearMs / YEAR_MS;
        },
        set yearProgress(value) {
            yearMs = value * YEAR_MS;
            place();
        },
        wind: 1,

        plantAnother() {
            yearMs = 0;
            plant();
        },

        update(deltaMs) {
            gustMs += deltaMs * (0.4 + 0.6 * model.wind);
            yearMs += deltaMs;
            if (yearMs >= YEAR_MS) {
                yearMs %= YEAR_MS;
                plant();
            }
            place();
        },
    };
    place();
    return model;

    /** Plans a new tree, by a rule of its own. */
    function plant(): void {
        const fork = random.between(0.27, 0.55);
        const lean = random.between(-0.4, 0.4);
        const curl = random.between(-0.07, 0.07);
        const shrink = random.between(0.72, 0.79);
        forkAngles[0] = random.between(-0.06, 0.06);
        lengths[0] = 1;
        starts[0] = 0;
        thicknesses[0] = 0.13;
        for (let i = 1; i < BRANCH_COUNT; i++) {
            const parent = (i - 1) >> 1;
            const side = i % 2 === 0 ? 1 : -1;
            forkAngles[i] = side * fork * (1 + side * lean) + curl + random.between(-0.09, 0.09);
            lengths[i] = lengths[parent] * shrink * random.between(0.86, 1.1);
            thicknesses[i] = thicknesses[parent] * 0.69;
            starts[i] = starts[parent] + GROW_MS * 0.8;
        }
        for (let i = 0; i < LEAF_COUNT; i++) {
            falls[i] = YEAR_MS * random.between(0.56, 0.76);
            flutters[i] = random.between(0, 2 * Math.PI);
            restHeights[i] = -random.next() * 0.11;
        }
        fitToHeight();
    }

    /** Scales the tree, so that every tree is as tall as every other when it's grown, whatever its rule. */
    function fitToHeight(): void {
        placeBranches(Infinity, 0);
        let highest = 0;
        let widest = 0;
        for (let i = 0; i < BRANCH_COUNT; i++) {
            highest = Math.max(highest, branches[i * 4 + 3]);
            widest = Math.max(widest, Math.abs(branches[i * 4 + 2]));
        }
        const scale = Math.min(1 / highest, WIDEST / widest);
        for (let i = 0; i < BRANCH_COUNT; i++) {
            lengths[i] *= scale;
            thicknesses[i] *= scale;
        }
    }

    function place(): void {
        placeBranches(yearMs, model.wind);
        placeLeaves();
    }

    /** Places every branch as it is at `atMs` through the year. A branch carries those that grow from it, so the wind adds up toward the twigs. */
    function placeBranches(atMs: number, wind: number): void {
        const seconds = gustMs / 1000;
        for (let i = 0; i < BRANCH_COUNT; i++) {
            const parent = (i - 1) >> 1;
            const isTrunk = i === 0;
            const at = i * 4;
            const x = isTrunk ? 0 : branches[parent * 4 + 2];
            const y = isTrunk ? 0 : branches[parent * 4 + 3];
            const sway = wind * (0.012 * Math.sin(seconds * 0.9 + y * 2) + 0.009 * Math.sin(seconds * 2.3 + i * 1.7));
            const angle = (isTrunk ? Math.PI / 2 : angles[parent]) + forkAngles[i] + (isTrunk ? sway * 0.4 : sway);
            const length = lengths[i] * clamp01((atMs - starts[i]) / GROW_MS);
            angles[i] = angle;
            branches[at] = x;
            branches[at + 1] = y;
            branches[at + 2] = x + Math.cos(angle) * length;
            // A tree that curls hard would reach into the ground
            branches[at + 3] = Math.max(0.05, y + Math.sin(angle) * length);
        }
    }

    function placeLeaves(): void {
        for (let i = 0; i < LEAF_COUNT; i++) {
            const branch = FIRST_LEAFY_BRANCH + (i >> 1);
            const side = i % 2 === 0 ? 1 : -1;
            const at = i * 4;
            const tipX = branches[branch * 4 + 2];
            const tipY = branches[branch * 4 + 3];
            const size = clamp01((yearMs - starts[branch] - GROW_MS) / BUD_MS);
            const angle = angles[branch] + side * 0.7;
            turns[i] = clamp01((yearMs - TURN_START_MS) / (falls[i] - TURN_START_MS));
            leaves[at + 3] = size * (1 - clamp01((yearMs - ROT_START_MS) / (YEAR_MS - FADE_MS - ROT_START_MS)));
            const fallingSeconds = (yearMs - falls[i]) / 1000;
            if (fallingSeconds <= 0) {
                leaves[at] = tipX;
                leaves[at + 1] = tipY;
                leaves[at + 2] = angle;
                continue;
            }
            // It swings from side to side as it falls, and then lies where it lands
            const restHeight = restHeights[i] - HILL_CURVE * tipX * tipX;
            const landingSeconds = (tipY - restHeight) / FALL_SPEED;
            const seconds = Math.min(fallingSeconds, landingSeconds);
            leaves[at] = tipX + 0.05 * (Math.sin(seconds * 2.6 + flutters[i]) - Math.sin(flutters[i])) + seconds * 0.03;
            leaves[at + 1] = tipY + (restHeight - tipY) * (seconds / landingSeconds);
            leaves[at + 2] = angle + seconds * 2.4;
        }
    }
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

const YEAR_MS = 76_000;
/** How long each branch takes to grow, and each leaf to open. */
const GROW_MS = 1300;
const BUD_MS = 2600;
/** When the leaves begin to turn, and when the fallen ones begin to rot away. */
const TURN_START_MS = YEAR_MS * 0.47;
const ROT_START_MS = YEAR_MS * 0.85;
const FADE_MS = 2500;
/** How fast a leaf falls, in tree heights a second. */
const FALL_SPEED = 0.2;
/** How quickly the ground drops away on either side of the trunk. */
const HILL_CURVE = 0.14;
/** How far the tree can reach to either side of its trunk, in tree heights. */
const WIDEST = 0.62;

function clamp01(value: number): number {
    return Math.min(1, Math.max(0, value));
}
