import type { Random } from '@mvtjs/game-kit/random';

// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

export type FernKind = 'broad' | 'narrow' | 'barbed';
export const FERN_KINDS: readonly FernKind[] = ['broad', 'narrow', 'barbed'];

/** The most dots that a fern has. */
export const DOT_COUNT = 60_000;
/** Roughly how tall every kind of fern is, in its own units. Its foot is at 0, 0, and y goes up. */
export const FERN_HEIGHT = 10;

/**
 * A fern made of the places that one dot jumps to. Each jump follows one of
 * four rules, chosen at random. The choices are made once, and kept. So as
 * the breeze or the kind of fern changes the rules, every dot moves smoothly
 * to its new place, and the fern bends rather than starting again.
 */
export interface FernModel {
    /** Where the dots landed, as x and y, in the order they landed. */
    readonly dots: Float32Array;
    /** Which of the four rules each jump followed. */
    readonly rules: Uint8Array;
    /** How many dots have landed so far. The ones after them in `dots` don't count yet. */
    readonly landedCount: number;
    /** Goes up each time the dots move, for a view that copies them. */
    readonly version: number;
    fernKind: FernKind;
    /** How strongly the breeze blows, from 0 to 1. */
    breeze: number;
    /** Starts again from the first dot. */
    readonly growAgain: () => void;
    readonly update: (deltaMs: number) => void;
}

// ---------------------------------------------------------------------------
// Options
// ---------------------------------------------------------------------------

export interface FernModelOptions {
    readonly random: Random;
    /** How old the fern is at first, in milliseconds. Defaults to 0, its first dot. */
    readonly ageMs?: number;
}

// ---------------------------------------------------------------------------
// Factory
// ---------------------------------------------------------------------------

export function createFernModel({ random, ageMs: startAgeMs = 0 }: FernModelOptions): FernModel {
    const dots = new Float32Array(DOT_COUNT * 2);
    const rules = new Uint8Array(DOT_COUNT);
    for (let i = 0; i < DOT_COUNT; i++) rules[i] = chooseRule(random.next());
    // The numbers of the four rules, which move toward those of the kind of fern chosen
    const numbers = Float64Array.from(RULES.broad);
    let ageMs = startAgeMs;
    let breezeMs = 0;
    let version = 0;

    const model: FernModel = {
        dots,
        rules,
        get landedCount() {
            const grown = Math.min(1, ageMs / GROW_MS);
            // A few dots at first, slowly enough to follow, and then more and more
            return Math.max(1, Math.floor(DOT_COUNT * grown * grown * grown));
        },
        get version() {
            return version;
        },
        fernKind: 'broad',
        breeze: 0.4,
        growAgain() {
            ageMs = 0;
        },
        update(deltaMs) {
            if (deltaMs === 0) return;
            ageMs = Math.min(GROW_MS, ageMs + deltaMs);
            breezeMs += deltaMs;
            const target = RULES[model.fernKind];
            const share = 1 - Math.exp(-deltaMs / MORPH_MS);
            for (let i = 0; i < numbers.length; i++) numbers[i] += (target[i] - numbers[i]) * share;
            jump();
        },
    };
    jump();
    return model;

    /** Makes every jump that has landed, from the first, by the rules as they are now. */
    function jump(): void {
        const count = model.landedCount;
        // The breeze turns the rule that carries the dot up the stem, so the bend adds up along it. Two swings out of step never quite repeat
        const bend = MAX_BEND * model.breeze * (Math.sin(breezeMs / 1300) + 0.6 * Math.sin(breezeMs / 810 + 1));
        let x = 0;
        let y = 0;
        for (let i = 0; i < count; i++) {
            const rule = rules[i] * NUMBERS_PER_RULE;
            const turn = rules[i] === STEM_RULE ? bend : 0;
            const nextX = numbers[rule] * x + (numbers[rule + 1] + turn) * y;
            y = (numbers[rule + 2] - turn) * x + numbers[rule + 3] * y + numbers[rule + 5];
            x = nextX + numbers[rule + 4];
            dots[i * 2] = x;
            dots[i * 2 + 1] = y;
        }
        version++;
    }
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

const GROW_MS = 30_000;
/** How quickly one kind of fern turns into another. */
const MORPH_MS = 500;
const MAX_BEND = 0.022;
const NUMBERS_PER_RULE = 6;
/** The rule that carries the dot a little higher and smaller, along the stem. */
const STEM_RULE = 1;

/**
 * Each kind of fern's four rules: the foot of the stem, the way up it, and
 * the lowest leaf on each side. A rule's six numbers are a, b, c, d, e and
 * f, and it moves the dot from (x, y) to (ax + by + e, cx + dy + f).
 */
const RULES: Readonly<Record<FernKind, readonly number[]>> = {
    broad: [
        0, 0, 0, 0.16, 0, 0,
        0.85, 0.04, -0.04, 0.85, 0, 1.6,
        0.2, -0.26, 0.23, 0.22, 0, 1.6,
        -0.15, 0.28, 0.26, 0.24, 0, 0.44,
    ],
    narrow: [
        0, 0, 0, 0.25, 0, -0.56,
        0.95, 0.005, -0.005, 0.93, -0.0028, 0.7,
        0.035, -0.2, 0.16, 0.04, -0.126, 0.028,
        -0.04, 0.2, 0.16, 0.04, 0.116, 0.168,
    ],
    barbed: [
        0, 0, 0, 0.25, 0, -0.56,
        0.95, 0.002, -0.002, 0.93, -0.0028, 0.7,
        0.035, -0.11, 0.27, 0.01, -0.07, 0.007,
        -0.04, 0.11, 0.27, 0.01, 0.066, 0.084,
    ],
};

/** Returns the rule for a throw of the dice from 0 to 1. The way up the stem comes up most often, since most of the fern is there. */
function chooseRule(thrown: number): number {
    if (thrown < 0.02) return 0;
    if (thrown < 0.86) return STEM_RULE;
    return thrown < 0.93 ? 2 : 3;
}
