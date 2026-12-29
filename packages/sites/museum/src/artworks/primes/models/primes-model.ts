// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

export type Spiral = 'square' | 'round';
export const SPIRALS: readonly Spiral[] = ['square', 'round'];
/** How many numbers each side of the whole square has, and so how many numbers there are. */
export const SQUARE_SIDE = 101;
export const NUMBER_COUNT = SQUARE_SIDE ** 2;
/** The highest number that the count can start at. */
export const MAX_FIRST_NUMBER = 100;

/**
 * Numbers laid out in a spiral, from the middle outward, with the primes
 * among them picked out. It counts them out one by one, faster and faster.
 * The visitor can pick one to see what divides it.
 */
export interface PrimesModel {
    /**
     * Where each number goes in the square spiral and in the round one, as x
     * and y from the middle. Numbers next to each other in the square are 1
     * apart.
     */
    readonly squareSpots: Float32Array;
    readonly roundSpots: Float32Array;
    /** For each number, 1 if it's a prime, and 0 if it isn't. */
    readonly primeFlags: Float32Array;
    /** Changes whenever `primeFlags` do. */
    readonly version: number;
    /** The number in the middle, a whole number from 1 to `MAX_FIRST_NUMBER`. */
    firstNumber: number;
    spiral: Spiral;
    /** How far the numbers have moved from the square spiral to the round one, from 0 to 1. */
    readonly roundness: number;
    /** How many numbers have been counted out so far. */
    readonly counted: number;
    /** How many of those are primes. */
    readonly primesCounted: number;
    /** How far from the middle the count has got in the square spiral. It moves smoothly, as `counted` doesn't. */
    readonly reach: number;
    /** Which of the numbers is picked, counting from 0 in the middle, or undefined if none is. */
    readonly picked: number | undefined;
    /** Picks the number closest to a point, or none if nothing has been counted out there. */
    readonly pickAt: (x: number, y: number) => void;
    readonly countAgain: () => void;
    readonly update: (deltaMs: number) => void;
}

// ---------------------------------------------------------------------------
// Options
// ---------------------------------------------------------------------------

export interface PrimesModelOptions {
    /** How long it has counted for already, in milliseconds. Defaults to 0. */
    readonly countedMs?: number;
}

// ---------------------------------------------------------------------------
// Factory
// ---------------------------------------------------------------------------

export function createPrimesModel({ countedMs: startMs = 0 }: PrimesModelOptions = {}): PrimesModel {
    const squareSpots = createSquareSpots();
    const roundSpots = createRoundSpots();
    const isDivided = findDividedNumbers(NUMBER_COUNT + MAX_FIRST_NUMBER);
    const primeFlags = new Float32Array(NUMBER_COUNT);
    /** How many primes there are among the first so many numbers. */
    const primesAmong = new Uint16Array(NUMBER_COUNT + 1);
    let firstNumber = 1;
    let version = 0;
    let countedMs = startMs;
    let roundness = 0;
    let spiral: Spiral = 'square';
    let picked: number | undefined;
    let restMs = REST_MS;
    flagPrimes();

    const model: PrimesModel = {
        squareSpots,
        roundSpots,
        primeFlags,
        get version() {
            return version;
        },
        get firstNumber() {
            return firstNumber;
        },
        set firstNumber(value) {
            const next = Math.round(Math.max(1, Math.min(MAX_FIRST_NUMBER, value)));
            restMs = LONG_REST_MS;
            if (next === firstNumber) return;
            firstNumber = next;
            flagPrimes();
        },
        get spiral() {
            return spiral;
        },
        set spiral(value) {
            spiral = value;
            restMs = LONG_REST_MS;
        },
        get roundness() {
            return roundness * roundness * (3 - 2 * roundness);
        },
        get counted() {
            return Math.max(1, Math.floor(measureCount()));
        },
        get reach() {
            return Math.sqrt(measureCount()) / 2;
        },
        get primesCounted() {
            return primesAmong[model.counted];
        },
        get picked() {
            return picked;
        },

        pickAt(x, y) {
            const { roundness: round, counted } = model;
            let closest: number | undefined;
            let closestBy = PICK_REACH * PICK_REACH;
            for (let i = 0; i < counted; i++) {
                const awayX = squareSpots[i * 2] * (1 - round) + roundSpots[i * 2] * round - x;
                const awayY = squareSpots[i * 2 + 1] * (1 - round) + roundSpots[i * 2 + 1] * round - y;
                const by = awayX * awayX + awayY * awayY;
                if (by >= closestBy) continue;
                closestBy = by;
                closest = i;
            }
            picked = closest;
            restMs = LONG_REST_MS;
        },

        countAgain() {
            countedMs = 0;
            picked = undefined;
        },

        update(deltaMs) {
            const target = spiral === 'round' ? 1 : 0;
            const step = deltaMs / BEND_MS;
            roundness = target > roundness ? Math.min(target, roundness + step) : Math.max(target, roundness - step);
            if (countedMs < COUNT_MS) {
                countedMs += deltaMs;
                return;
            }
            // Once they're all there, it bends one spiral into the other from time to time
            restMs -= deltaMs;
            if (restMs > 0) return;
            restMs = REST_MS;
            spiral = spiral === 'round' ? 'square' : 'round';
        },
    };
    return model;

    /** Returns how many numbers have been counted, with part of one for the next. */
    function measureCount(): number {
        const part = Math.min(1, countedMs / COUNT_MS);
        return NUMBER_COUNT * part * part * part;
    }

    function flagPrimes(): void {
        version++;
        for (let i = 0; i < NUMBER_COUNT; i++) {
            primeFlags[i] = isDivided[firstNumber + i] === 0 ? 1 : 0;
            primesAmong[i + 1] = primesAmong[i] + primeFlags[i];
        }
    }
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

const COUNT_MS = 36_000;
const BEND_MS = 5000;
const REST_MS = 16_000;
const LONG_REST_MS = 30_000;
/** How far from a number a point can be and still pick it. */
const PICK_REACH = 3;

/** Finds which numbers up to `highest` something other than 1 and themselves divides, by crossing out the multiples of each prime in turn. */
function findDividedNumbers(highest: number): Uint8Array {
    const isDivided = new Uint8Array(highest + 1);
    // 0 and 1 aren't primes either
    isDivided[0] = 1;
    isDivided[1] = 1;
    for (let prime = 2; prime * prime <= highest; prime++) {
        if (isDivided[prime] === 1) continue;
        for (let multiple = prime * prime; multiple <= highest; multiple += prime) isDivided[multiple] = 1;
    }
    return isDivided;
}

/** Steps outward from the middle: one to the right, one up, two to the left, two down, three to the right, and so on. */
function createSquareSpots(): Float32Array {
    const spots = new Float32Array(NUMBER_COUNT * 2);
    let x = 0;
    let y = 0;
    let stepX = 1;
    let stepY = 0;
    let sideLength = 1;
    let stepsLeft = 1;
    let isSecondSide = false;
    for (let i = 0; i < NUMBER_COUNT; i++) {
        spots[i * 2] = x;
        spots[i * 2 + 1] = y;
        x += stepX;
        y += stepY;
        stepsLeft--;
        if (stepsLeft > 0) continue;
        // A turn to the left, as seen on a screen, where y points down
        const turnedX = stepY;
        stepY = -stepX;
        stepX = turnedX;
        if (isSecondSide) sideLength++;
        isSecondSide = !isSecondSide;
        stepsLeft = sideLength;
    }
    return spots;
}

/** Winds the numbers round so that every square number is on a line to the right of the middle. */
function createRoundSpots(): Float32Array {
    const spots = new Float32Array(NUMBER_COUNT * 2);
    for (let i = 0; i < NUMBER_COUNT; i++) {
        const turns = Math.sqrt(i);
        const distance = turns / 2;
        spots[i * 2] = Math.cos(turns * 2 * Math.PI) * distance;
        spots[i * 2 + 1] = -Math.sin(turns * 2 * Math.PI) * distance;
    }
    return spots;
}
