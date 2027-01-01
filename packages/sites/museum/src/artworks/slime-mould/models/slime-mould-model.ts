import type { Random } from '@mvtjs/game-kit/random';

// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

export const MAX_CRUMBS = 13;

/**
 * A slime mould on square ground, 1 across. Thousands of specks of it creep
 * along, and each leaves a trail that fades. A speck turns toward the
 * strongest trail ahead of it, or toward food. So the busy trails grow busier,
 * and the rest wither.
 */
export interface SlimeMouldModel {
    /** How many cells of ground there are each way. */
    readonly cellsAcross: number;
    /** How thick the mould is in each cell, from 0 to 1, a row at a time. */
    readonly thickness: Float32Array;
    /** Each crumb's place, as x and y, and its size, which is 0 where there's no crumb. */
    readonly crumbs: Float32Array;
    /** Goes up whenever the mould moves. */
    readonly version: number;
    /** How hungry it is, from 0 to 1. A hungry mould smells food from farther off. */
    hunger: number;
    /** Drops a crumb, in place of the oldest if there are too many. */
    readonly dropCrumb: (x: number, y: number) => void;
    /** Clears the ground, and lays out new crumbs. */
    readonly startAgain: () => void;
    readonly update: (deltaMs: number) => void;
}

// ---------------------------------------------------------------------------
// Options
// ---------------------------------------------------------------------------

export interface SlimeMouldModelOptions {
    readonly random: Random;
}

// ---------------------------------------------------------------------------
// Factory
// ---------------------------------------------------------------------------

export function createSlimeMouldModel({ random }: SlimeMouldModelOptions): SlimeMouldModel {
    const xs = new Float32Array(SPECKS);
    const ys = new Float32Array(SPECKS);
    const headings = new Float32Array(SPECKS);
    /** Whether each cell has a speck in it. There's only room for one, so they never gather into a single rope. */
    const isTaken = new Uint8Array(CELLS * CELLS);
    const trails = new Float32Array(CELLS * CELLS);
    const thickness = new Float32Array(CELLS * CELLS);
    const scratch = new Float32Array(CELLS * CELLS);
    /** How strongly each cell smells of food. */
    const smells = new Float32Array(CELLS * CELLS);
    const crumbs = new Float32Array(MAX_CRUMBS * 3);
    let nextCrumb = 0;
    /** How long until a crumb falls by itself, in place of the oldest, so that the mould always has somewhere new to go. */
    let crumbMs = CRUMB_MS;
    let hunger = 0.5;
    let version = 0;
    let waitMs = 0;
    startAgain();
    // The visitor finds it with its first paths made
    for (let i = 0; i < 24; i++) step();

    return {
        cellsAcross: CELLS,
        thickness,
        crumbs,
        dropCrumb,
        startAgain,
        get version() {
            return version;
        },
        get hunger() {
            return hunger;
        },
        set hunger(value) {
            hunger = value;
            spreadSmells();
        },

        update(deltaMs) {
            if (deltaMs === 0) return;
            crumbMs -= deltaMs;
            if (crumbMs <= 0) dropCrumb(random.between(0.08, 0.92), random.between(0.08, 0.92));
            waitMs = Math.min(2 * STEP_MS, waitMs + deltaMs);
            while (waitMs >= STEP_MS) {
                waitMs -= STEP_MS;
                step();
            }
        },
    };

    function startAgain(): void {
        crumbs.fill(0);
        nextCrumb = 0;
        for (let i = 0; i < FIRST_CRUMBS; i++) {
            // The best of a few places is the one that's farthest from the other crumbs
            let bestX = 0.5;
            let bestY = 0.5;
            let best = -1;
            for (let tries = 0; tries < 12; tries++) {
                const x = random.between(0.08, 0.92);
                const y = random.between(0.08, 0.92);
                let nearest = 1;
                for (let j = 0; j < i; j++) nearest = Math.min(nearest, Math.hypot(crumbs[j * 3] - x, crumbs[j * 3 + 1] - y));
                if (nearest <= best) continue;
                best = nearest;
                bestX = x;
                bestY = y;
            }
            addCrumb(bestX, bestY);
        }
        trails.fill(0);
        thickness.fill(0);
        isTaken.fill(0);
        for (let i = 0; i < SPECKS; i++) {
            const angle = random.between(0, 2 * Math.PI);
            const away = 0.45 * CELLS * Math.sqrt(random.next());
            xs[i] = CELLS / 2 + away * Math.cos(angle);
            ys[i] = CELLS / 2 + away * Math.sin(angle);
            headings[i] = random.between(0, 2 * Math.PI);
            isTaken[findCell(xs[i], ys[i])] = 1;
        }
        spreadSmells();
        version++;
    }

    function dropCrumb(x: number, y: number): void {
        addCrumb(Math.max(0.05, Math.min(0.95, x)), Math.max(0.05, Math.min(0.95, y)));
        spreadSmells();
        crumbMs = CRUMB_MS;
    }

    function addCrumb(x: number, y: number): void {
        crumbs[nextCrumb * 3] = x;
        crumbs[nextCrumb * 3 + 1] = y;
        crumbs[nextCrumb * 3 + 2] = random.between(0.016, 0.022);
        nextCrumb = (nextCrumb + 1) % MAX_CRUMBS;
    }

    function spreadSmells(): void {
        const reach = CELLS * (0.035 + 0.06 * hunger);
        smells.fill(0);
        for (let i = 0; i < MAX_CRUMBS; i++) {
            if (crumbs[i * 3 + 2] === 0) continue;
            const middleX = crumbs[i * 3] * CELLS;
            const middleY = crumbs[i * 3 + 1] * CELLS;
            const farthest = reach * 5;
            for (let y = Math.max(0, Math.floor(middleY - farthest)); y < Math.min(CELLS, middleY + farthest); y++) {
                for (let x = Math.max(0, Math.floor(middleX - farthest)); x < Math.min(CELLS, middleX + farthest); x++) {
                    const dx = x + 0.5 - middleX;
                    const dy = y + 0.5 - middleY;
                    smells[y * CELLS + x] += 0.4 * Math.exp(-Math.sqrt(dx * dx + dy * dy) / reach);
                }
            }
        }
    }

    function step(): void {
        version++;
        for (let i = 0; i < SPECKS; i++) {
            const heading = headings[i];
            const ahead = sense(i, heading);
            const left = sense(i, heading - SENSE_ANGLE);
            const right = sense(i, heading + SENSE_ANGLE);
            let next = heading;
            if (left > ahead && right > ahead) next += random.next() < 0.5 ? -TURN : TURN;
            else if (left > right && left > ahead) next -= TURN;
            else if (right > left && right > ahead) next += TURN;
            const x = xs[i] + Math.cos(next) * SPEED;
            const y = ys[i] + Math.sin(next) * SPEED;
            const from = findCell(xs[i], ys[i]);
            const to = findCell(x, y);
            if (x < 2 || y < 2 || x >= CELLS - 2 || y >= CELLS - 2 || (to !== from && isTaken[to] === 1)) {
                // There's no room there, so it goes off some other way
                headings[i] = random.between(0, 2 * Math.PI);
                continue;
            }
            isTaken[from] = 0;
            isTaken[to] = 1;
            xs[i] = x;
            ys[i] = y;
            headings[i] = next;
            trails[to] += TRAIL;
        }
        fadeTrails();
        thicken();
    }

    function sense(i: number, heading: number): number {
        const x = Math.floor(xs[i] + Math.cos(heading) * SENSE_REACH);
        const y = Math.floor(ys[i] + Math.sin(heading) * SENSE_REACH);
        if (x < 0 || y < 0 || x >= CELLS || y >= CELLS) return -1;
        const at = y * CELLS + x;
        return trails[at] + smells[at];
    }

    /** Every trail spreads a little, and fades a little. */
    function fadeTrails(): void {
        for (let y = 1; y < CELLS - 1; y++) {
            const row = y * CELLS;
            for (let at = row + 1; at < row + CELLS - 1; at++) {
                const sides = trails[at - 1] + trails[at + 1] + trails[at - CELLS] + trails[at + CELLS];
                scratch[at] = (trails[at] * (1 - SPREAD) + sides * SPREAD * 0.25) * KEEP;
            }
        }
        trails.set(scratch);
    }

    /** The mould is thick where specks have been about lately, in a cell and in those round it. */
    function thicken(): void {
        for (let y = 1; y < CELLS - 1; y++) {
            const row = y * CELLS;
            for (let at = row + 1; at < row + CELLS - 1; at++) {
                const sides = isTaken[at - 1] + isTaken[at + 1] + isTaken[at - CELLS] + isTaken[at + CELLS];
                thickness[at] += ((isTaken[at] + sides) * 0.2 - thickness[at]) * 0.12;
            }
        }
    }
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

const SPECKS = 2200;
const CELLS = 168;
const FIRST_CRUMBS = 10;
const STEP_MS = 30;
const CRUMB_MS = 22_000;
const SPEED = 1;
const TURN = 0.79;
const SENSE_ANGLE = 0.6;
const SENSE_REACH = 6;
/** How much each speck adds to the trail in its cell. */
const TRAIL = 0.8;
const SPREAD = 0.8;
const KEEP = 0.9;

function findCell(x: number, y: number): number {
    return Math.floor(y) * CELLS + Math.floor(x);
}
