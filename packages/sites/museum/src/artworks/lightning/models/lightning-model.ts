import type { Random } from '@mvtjs/game-kit/random';

// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

/** The most short lengths that a bolt is made of. */
export const MOST_BRANCHES = 900;
/** The picture is 1 high, and this wide. The plain starts this far down. */
export const SKY_WIDTH = 56 / 76;
export const GROUND_LEVEL = 0.86;

/**
 * A storm over a plain. A bolt starts as faint tips that feel their way down
 * from the cloud, a short length at a time, and fork as they go. When one
 * meets the ground, the charge runs along that way alone, and flashes.
 */
export interface LightningModel {
    /** Where each length of the bolt starts and ends, as x and y, one after another. */
    readonly starts: Float32Array;
    readonly ends: Float32Array;
    /** How much each length carries: 1 along the way to the ground, and less along the others. */
    readonly shares: Float32Array;
    /** How many lengths the bolt has. */
    readonly count: number;
    /** Changes whenever they do. */
    readonly version: number;
    /** Whether the bolt is still feeling its way down. */
    readonly isSearching: boolean;
    /** How bright the flash is, from 0 to 1. */
    readonly flash: number;
    /** Where across the picture the last bolt left the cloud. */
    readonly cloudX: number;
    readonly seconds: number;
    /** How many bolts come in a minute, by themselves. */
    boltsPerMinute: number;
    /** How often a tip forks, from 0 to 1. */
    forking: number;
    /** Starts a bolt that makes for a place across the plain, unless one has only just flashed. */
    readonly strike: (x: number) => void;
    readonly update: (deltaMs: number) => void;
}

// ---------------------------------------------------------------------------
// Options
// ---------------------------------------------------------------------------

export interface LightningModelOptions {
    readonly random: Random;
}

// ---------------------------------------------------------------------------
// Factory
// ---------------------------------------------------------------------------

export function createLightningModel({ random }: LightningModelOptions): LightningModel {
    const starts = new Float32Array(MOST_BRANCHES * 2);
    const ends = new Float32Array(MOST_BRANCHES * 2);
    const shares = new Float32Array(MOST_BRANCHES);
    /** The length that each one grew from, or -1 for the first. */
    const parents = new Int16Array(MOST_BRANCHES);
    const tips: Tip[] = [];
    let count = 0;
    let version = 0;
    let isSearching = false;
    let flashSeconds = Infinity;
    let flash = 0;
    let cloudX = SKY_WIDTH / 2;
    let targetX = SKY_WIDTH / 2;
    let seconds = 0;
    let boltsPerMinute = 9;
    let forking = 0.5;
    /** How much of the wait for the next bolt is over, as a share of it. */
    let due = 0.7;
    let stepMs = 0;

    return {
        starts,
        ends,
        shares,
        get count() {
            return count;
        },
        get version() {
            return version;
        },
        get isSearching() {
            return isSearching;
        },
        get flash() {
            return flash;
        },
        get cloudX() {
            return cloudX;
        },
        get seconds() {
            return seconds;
        },
        get boltsPerMinute() {
            return boltsPerMinute;
        },
        set boltsPerMinute(value) {
            boltsPerMinute = value;
        },
        get forking() {
            return forking;
        },
        set forking(value) {
            forking = value;
        },
        strike,

        update(deltaMs) {
            const deltaSeconds = deltaMs / 1000;
            seconds += deltaSeconds;
            flashSeconds += deltaSeconds;
            flash = measureFlash(flashSeconds);
            if (isSearching) {
                stepMs += deltaMs;
                while (stepMs >= STEP_MS && isSearching) {
                    stepMs -= STEP_MS;
                    grow();
                }
                return;
            }
            due += (deltaSeconds * boltsPerMinute) / 60;
            if (due >= 1) strike(random.between(0.12, 0.88) * SKY_WIDTH);
        },
    };

    function strike(x: number): void {
        if (isSearching || flashSeconds < LEAST_GAP_SECONDS) return;
        due = random.between(0, 0.4);
        stepMs = 0;
        isSearching = true;
        targetX = Math.max(0.04, Math.min(SKY_WIDTH - 0.04, x));
        cloudX = Math.max(0.1, Math.min(SKY_WIDTH - 0.1, targetX + random.between(-0.16, 0.16)));
        count = 0;
        tips.length = 0;
        tips.push({ x: cloudX, y: CLOUD_LEVEL, parent: -1, lean: 0, isFirst: true, left: Infinity });
        version++;
    }

    /** Moves every tip on by one length. */
    function grow(): void {
        version++;
        for (let i = tips.length - 1; i >= 0; i--) {
            const tip = tips[i];
            if (count >= MOST_BRANCHES || tip.left <= 0) {
                if (!tip.isFirst) tips.splice(i, 1);
                else land();
                if (!isSearching) return;
                continue;
            }
            const down = (tip.y - CLOUD_LEVEL) / (GROUND_LEVEL - CLOUD_LEVEL);
            // The first one makes for its target, more surely as it nears the ground
            const lean = tip.isFirst
                ? ((targetX - tip.x) / Math.max(0.05, GROUND_LEVEL - tip.y)) * (0.25 + 0.75 * down)
                : tip.lean;
            const angle = Math.atan(lean) + random.between(-0.85, 0.85);
            const length = LENGTH * random.between(0.6, 1.4);
            const x = tip.x + Math.sin(angle) * length;
            const y = Math.min(GROUND_LEVEL, tip.y + Math.cos(angle) * length * (tip.isFirst ? 1 : 0.85));
            const index = count++;
            starts[index * 2] = tip.x;
            starts[index * 2 + 1] = tip.y;
            ends[index * 2] = x;
            ends[index * 2 + 1] = y;
            shares[index] = tip.isFirst ? 0.6 : 0.34;
            parents[index] = tip.parent;
            tip.x = x;
            tip.y = y;
            tip.parent = index;
            tip.left--;
            if (random.next() < 0.02 + 0.13 * forking * (tip.isFirst ? 1.4 : 0.7) && tips.length < MOST_TIPS) {
                const side = random.next() < 0.5 ? -1 : 1;
                tips.push({ x, y, parent: index, lean: side * random.between(0.35, 1.35), isFirst: false, left: 6 + random.nextIndex(26) });
            }
            if (tip.isFirst && y >= GROUND_LEVEL) {
                land();
                return;
            }
        }
    }

    /** The first tip has met the ground. The way back up from it takes the charge. */
    function land(): void {
        isSearching = false;
        flashSeconds = 0;
        for (let i = 0; i < count; i++) shares[i] = 0.26;
        const first = tips.find((tip) => tip.isFirst);
        for (let i = first?.parent ?? -1; i >= 0; i = parents[i]) shares[i] = 1;
    }
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** The end of a branch, which grows. */
interface Tip {
    x: number;
    y: number;
    /** The length that it's the end of. */
    parent: number;
    /** How far it goes across for each step down. */
    readonly lean: number;
    /** Whether it's the one that will meet the ground. */
    readonly isFirst: boolean;
    /** How many more lengths it grows. */
    left: number;
}

const CLOUD_LEVEL = 0.17;
/** How long one length is, and how long it takes to grow. */
const LENGTH = 0.0135;
const STEP_MS = 14;
const MOST_TIPS = 26;
/** The least time from one flash to the next bolt. */
const LEAST_GAP_SECONDS = 1.3;
/** A second, dimmer flash runs down the same way, this long after the first. */
const SECOND_FLASH_SECONDS = 0.38;

function measureFlash(age: number): number {
    const first = Math.exp(-age / 0.16);
    const second = age < SECOND_FLASH_SECONDS ? 0 : 0.55 * Math.exp((SECOND_FLASH_SECONDS - age) / 0.24);
    const flash = Math.max(first, second);
    return flash < 0.002 ? 0 : flash;
}
