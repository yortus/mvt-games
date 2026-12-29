import type { Random } from '@mvtjs/game-kit/random';
import { createIsland, type Island } from './island';

// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

/**
 * A map that colours itself, so that no two countries that share a border
 * are alike. It always goes on to the country with the fewest colours left
 * to choose from. When a country has none, it goes back and changes its mind.
 */
export interface FourColoursModel {
    readonly island: Island;
    /** Each country's colour, from 1, or 0 for one that has none yet. */
    readonly colours: Uint8Array;
    /** Whether it has finished. With three colours, it may give up on some countries, and leave them blank. */
    readonly isDone: boolean;
    /** How many times it has changed its mind about this map. */
    readonly undoCount: number;
    /** Goes up with each new map. */
    readonly mapNumber: number;
    /** How many colours it can use. To change it colours the same map again. */
    colourCount: number;
    /** How many countries it colours in a second. */
    speed: number;
    /**
     * Gives a country the next colour, once the map is done. A neighbour that
     * now matches takes the old colour, and so do the ones that match that
     * neighbour, and on along the chain until nothing matches.
     */
    readonly changeColour: (country: number) => void;
    readonly drawMap: () => void;
    readonly update: (deltaMs: number) => void;
}

// ---------------------------------------------------------------------------
// Options
// ---------------------------------------------------------------------------

export interface FourColoursModelOptions {
    readonly random: Random;
}

// ---------------------------------------------------------------------------
// Factory
// ---------------------------------------------------------------------------

export function createFourColoursModel({ random }: FourColoursModelOptions): FourColoursModel {
    let island = createIsland(random);
    let colours = new Uint8Array(island.countryCount);
    /** The countries that have been coloured, in order. */
    let coloured: number[] = [];
    /** The colours that have led nowhere for each country, given the ones before it. One bit for each. */
    let failed = new Uint8Array(island.countryCount);
    /** The country to try again, after changing its mind about it. */
    let retry: number | undefined;
    /** The countries that a touch has yet to change, and how soon each one does. */
    let changes: { country: number; colour: number; inMs: number }[] = [];
    let colourCount = 4;
    let speed = USUAL_SPEED;
    let isDone = false;
    let undoCount = 0;
    let mapNumber = 0;
    let waitMs = 0;
    let doneMs = 0;
    // The visitor finds it part way through
    while (coloured.length < island.countryCount * 0.4) step();

    return {
        drawMap,
        get island() {
            return island;
        },
        get colours() {
            return colours;
        },
        get isDone() {
            return isDone;
        },
        get undoCount() {
            return undoCount;
        },
        get mapNumber() {
            return mapNumber;
        },
        get colourCount() {
            return colourCount;
        },
        set colourCount(value) {
            colourCount = value;
            startColouring();
        },
        get speed() {
            return speed;
        },
        set speed(value) {
            speed = value;
        },

        changeColour(country) {
            if (!isDone || changes.length > 0 || country < 0 || colours[country] === 0) return;
            doneMs = 0;
            const from = colours[country];
            const to = (from % colourCount) + 1;
            // Every country that can be reached through these two colours alone changes from the one to the other
            const chain = [country];
            const depths = new Map([[country, 0]]);
            for (let i = 0; i < chain.length; i++) {
                const depth = depths.get(chain[i]) ?? 0;
                changes.push({ country: chain[i], colour: colours[chain[i]] === from ? to : from, inMs: depth * RIPPLE_MS });
                for (const next of island.neighbours[chain[i]]) {
                    if (depths.has(next) || (colours[next] !== from && colours[next] !== to)) continue;
                    depths.set(next, depth + 1);
                    chain.push(next);
                }
            }
            makeChanges(0);
        },

        update(deltaMs) {
            if (deltaMs === 0) return;
            if (changes.length > 0) {
                makeChanges(deltaMs);
                return;
            }
            if (isDone) {
                doneMs += deltaMs;
                if (doneMs >= DONE_MS) drawMap();
                return;
            }
            const stepMs = 1000 / speed;
            waitMs = Math.min(3 * stepMs, waitMs + deltaMs);
            while (waitMs >= stepMs && !isDone) {
                waitMs -= stepMs;
                step();
            }
        },
    };

    function drawMap(): void {
        island = createIsland(random);
        colours = new Uint8Array(island.countryCount);
        failed = new Uint8Array(island.countryCount);
        mapNumber++;
        startColouring();
    }

    function startColouring(): void {
        colours.fill(0);
        failed.fill(0);
        coloured = [];
        changes = [];
        retry = undefined;
        isDone = false;
        undoCount = 0;
        doneMs = 0;
        waitMs = 0;
    }

    /** Colours one country, or changes its mind about the last one. */
    function step(): void {
        const country = retry ?? findNextCountry();
        if (country === undefined) {
            isDone = true;
            return;
        }
        const colour = pickColour(findColoursLeft(country) & ~failed[country]);
        if (colour > 0) {
            colours[country] = colour;
            coloured.push(country);
            retry = undefined;
            return;
        }
        // Nothing fits, so the last country has to be something else
        failed[country] = 0;
        const last = coloured.pop();
        undoCount++;
        if (last === undefined || undoCount > MOST_UNDOS) {
            fillWhatFits();
            isDone = true;
            return;
        }
        failed[last] |= 1 << colours[last];
        colours[last] = 0;
        retry = last;
    }

    /** Colours every blank country that still can be, once it's clear that they can't all be. */
    function fillWhatFits(): void {
        for (let i = 0; i < island.countryCount; i++) if (colours[i] === 0) colours[i] = pickColour(findColoursLeft(i));
    }

    /** Returns the blank country with the fewest colours left. Of those, it's the one with the most neighbours. */
    function findNextCountry(): number | undefined {
        let best: number | undefined;
        let fewest = Infinity;
        for (let i = 0; i < island.countryCount; i++) {
            if (colours[i] !== 0) continue;
            const left = countBits(findColoursLeft(i)) - island.neighbours[i].length / 100;
            if (left >= fewest) continue;
            fewest = left;
            best = i;
        }
        return best;
    }

    /** Returns the colours that none of a country's neighbours has, with one bit for each. */
    function findColoursLeft(country: number): number {
        // Bits 1 to `colourCount`
        let left = (1 << (colourCount + 1)) - 2;
        const beside = island.neighbours[country];
        for (let i = 0; i < beside.length; i++) left &= ~(1 << colours[beside[i]]);
        return left;
    }

    /** Picks one of the colours in `choices`, or 0 when there are none. */
    function pickColour(choices: number): number {
        let count = 0;
        let picked = 0;
        for (let colour = 1; colour <= colourCount; colour++) {
            if ((choices & (1 << colour)) === 0) continue;
            count++;
            if (random.nextIndex(count) === 0) picked = colour;
        }
        return picked;
    }

    function makeChanges(deltaMs: number): void {
        for (let i = changes.length - 1; i >= 0; i--) {
            const change = changes[i];
            change.inMs -= deltaMs;
            if (change.inMs > 0) continue;
            colours[change.country] = change.colour;
            changes.splice(i, 1);
        }
        // The change may have made room for a country that had to stay blank
        if (changes.length === 0) fillWhatFits();
    }
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

const USUAL_SPEED = 5;
const DONE_MS = 16_000;
const RIPPLE_MS = 130;
/** How often it changes its mind before it gives up. Four colours never need this many. */
const MOST_UNDOS = 90;

function countBits(value: number): number {
    let count = 0;
    for (let left = value; left > 0; left &= left - 1) count++;
    return count;
}
