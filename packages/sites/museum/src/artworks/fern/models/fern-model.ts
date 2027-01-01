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
 *
 * The visitor can hold a leaf by its tip and move it. Every leaf on a side is
 * a copy of the lowest one there, so a change to the rule that draws it
 * changes them all. The tip of the fern bends the stem in the same way. The
 * fern keeps the visitor's shape for a while, and then slowly grows out of it.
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
    /** Which kind it is. Choosing one straightens whatever the visitor has bent. */
    fernKind: FernKind;
    /** How strongly the breeze blows, from 0 to 1. */
    breeze: number;
    /** Whether the visitor is holding a leaf, and where its tip is. */
    readonly isLeafHeld: boolean;
    readonly heldX: number;
    readonly heldY: number;
    /** Holds the leaf nearest to a place, or the tip of the fern. The breeze drops until it's released. */
    readonly holdLeafNear: (x: number, y: number) => void;
    /** Moves the held leaf along with a place, which is where it was held at first. */
    readonly moveLeafTo: (x: number, y: number) => void;
    readonly releaseLeaf: () => void;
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
    /** The numbers that they move toward: those of a kind of fern, or the visitor's own. */
    const targets = Float64Array.from(RULES.broad);
    let fernKind: FernKind = 'broad';
    /** How long the visitor's own shape has left. */
    let keptMs = 0;
    let morphMs = MORPH_MS;
    let held: HeldLeaf | undefined;
    // A place that `follow` has just moved
    const place = { x: 0, y: 0 };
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
        get fernKind() {
            return fernKind;
        },
        set fernKind(value) {
            fernKind = value;
            targets.set(RULES[value]);
            keptMs = 0;
            morphMs = MORPH_MS;
            held = undefined;
        },
        breeze: 0.4,

        get isLeafHeld() {
            return held !== undefined;
        },
        get heldX() {
            return held?.x ?? 0;
        },
        get heldY() {
            return held?.y ?? 0;
        },

        holdLeafNear(x, y) {
            const leaf = findLeafNear(x, y);
            held = { ...leaf, offX: leaf.x - x, offY: leaf.y - y };
        },

        moveLeafTo(x, y) {
            if (held === undefined) return;
            if (held.rule === STEM_RULE) bendStem(x + held.offX, y + held.offY);
            else bendLeaf(held, x + held.offX, y + held.offY);
            // The leaf can't go everywhere that the visitor's hand does
            const { x: tipX, y: tipY } = findTip(held.rule, held.stepsUp);
            held.x = tipX;
            held.y = tipY;
            targets.set(numbers);
            keptMs = KEEP_MS;
        },

        releaseLeaf() {
            held = undefined;
        },

        growAgain() {
            ageMs = 0;
            if (keptMs > 0) keptMs = KEEP_MS;
        },
        update(deltaMs) {
            if (deltaMs === 0) return;
            // Held early on, it grows quickly, so that there's a fern to see
            ageMs = Math.min(GROW_MS, ageMs + deltaMs * (held === undefined ? 1 : HELD_HURRY));
            // A leaf that the visitor holds stays where it's put
            if (held === undefined) {
                breezeMs += deltaMs;
                if (keptMs > 0) {
                    keptMs -= deltaMs;
                    if (keptMs <= 0) {
                        targets.set(RULES[fernKind]);
                        morphMs = SLOW_MORPH_MS;
                    }
                }
                const share = 1 - Math.exp(-deltaMs / morphMs);
                for (let i = 0; i < numbers.length; i++) numbers[i] += (targets[i] - numbers[i]) * share;
            }
            jump();
        },
    };
    jump();
    return model;

    /** Makes every jump that has landed, from the first, by the rules as they are now. */
    function jump(): void {
        const count = model.landedCount;
        const bend = findBend();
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

    /** The breeze turns the rule that carries the dot up the stem, so the bend adds up along it. Two swings out of step never quite repeat. */
    function findBend(): number {
        return MAX_BEND * model.breeze * (Math.sin(breezeMs / 1300) + 0.6 * Math.sin(breezeMs / 810 + 1));
    }

    /** Moves `place` by a rule, as a jump does. */
    function follow(rule: number): void {
        const at = rule * NUMBERS_PER_RULE;
        const turn = rule === STEM_RULE ? findBend() : 0;
        const { x, y } = place;
        place.x = numbers[at] * x + (numbers[at + 1] + turn) * y + numbers[at + 4];
        place.y = (numbers[at + 2] - turn) * x + numbers[at + 3] * y + numbers[at + 5];
    }

    /** Moves `place` back to where the stem's rule would have carried it from. */
    function followStemBack(): void {
        const at = STEM_RULE * NUMBERS_PER_RULE;
        const [a, d, turn] = [numbers[at], numbers[at + 3], findBend()];
        const b = numbers[at + 1] + turn;
        const c = numbers[at + 2] - turn;
        const x = place.x - numbers[at + 4];
        const y = place.y - numbers[at + 5];
        const size = a * d - b * c;
        place.x = (d * x - b * y) / size;
        place.y = (a * y - c * x) / size;
    }

    /** Returns the tip of the fern, for the stem's rule, or the tip of a leaf, by its side's rule and how many steps up the stem it is. */
    function findTip(rule: number, stepsUp: number): { readonly x: number; readonly y: number } {
        // Up the stem for ever, which comes to rest at the fern's tip
        place.x = 0;
        place.y = 0;
        for (let i = 0; i < 200; i++) follow(STEM_RULE);
        if (rule !== STEM_RULE) {
            follow(rule);
            for (let i = 0; i < stepsUp; i++) follow(STEM_RULE);
        }
        return { x: place.x, y: place.y };
    }

    /** Returns the leaf, or the top of the stem, that passes closest to a place. */
    function findLeafNear(x: number, y: number): Leaf {
        const top = findTip(STEM_RULE, 0);
        place.x = 0;
        place.y = 0;
        for (let i = 0; i < LEAVES_A_SIDE; i++) follow(STEM_RULE);
        let nearest: Leaf = { rule: STEM_RULE, stepsUp: 0, ...top };
        let least = findDistance(x, y, place, top);
        for (let rule = STEM_RULE + 1; rule < 4; rule++) {
            for (let stepsUp = 0; stepsUp < LEAVES_A_SIDE; stepsUp++) {
                const tip = findTip(rule, stepsUp);
                // The leaf starts where the foot of the whole fern is copied to
                place.x = 0;
                place.y = 0;
                follow(rule);
                for (let i = 0; i < stepsUp; i++) follow(STEM_RULE);
                const distance = findDistance(x, y, place, tip);
                if (distance >= least) continue;
                least = distance;
                nearest = { rule, stepsUp, ...tip };
            }
        }
        return nearest;
    }

    /** Turns and stretches one side's leaves, so that the tip of this one comes to a place. */
    function bendLeaf({ rule, stepsUp }: Leaf, x: number, y: number): void {
        // Where the lowest leaf's tip has to be, for this one to be there
        place.x = x;
        place.y = y;
        for (let i = 0; i < stepsUp; i++) followStemBack();
        const { x: wantedX, y: wantedY } = place;
        const { x: tipX, y: tipY } = findTip(rule, 0);
        const at = rule * NUMBERS_PER_RULE;
        const footX = numbers[at + 4];
        const footY = numbers[at + 5];
        const length = Math.hypot(tipX - footX, tipY - footY);
        const wanted = Math.max(SHORTEST_LEAF, Math.min(LONGEST_LEAF, Math.hypot(wantedX - footX, wantedY - footY)));
        const angle = Math.atan2(wantedY - footY, wantedX - footX) - Math.atan2(tipY - footY, tipX - footX);
        turnAndScale(at, angle, wanted / length);
    }

    /** Bends the stem and stretches it, so that the tip of the fern comes to a place. */
    function bendStem(x: number, y: number): void {
        // The tip is where the stem's rule leaves a dot in place. So the rule has to turn and shrink the tip into the tip less the rule's own step
        const at = STEM_RULE * NUMBERS_PER_RULE;
        const size = x * x + y * y;
        if (size < 1) return;
        const lessX = x - numbers[at + 4];
        const lessY = y - numbers[at + 5];
        let across = (lessX * x + lessY * y) / size;
        let turned = (lessY * x - lessX * y) / size;
        const scale = Math.hypot(across, turned);
        // Much more than this and the leaves would never come to an end, and much less leaves hardly any
        const kept = Math.max(LEAST_STEM_SCALE, Math.min(MOST_STEM_SCALE, scale)) / scale;
        across *= kept;
        turned *= kept;
        // The breeze's own turn is added as a dot jumps
        const bend = findBend();
        numbers[at] = across;
        numbers[at + 1] = -turned - bend;
        numbers[at + 2] = turned + bend;
        numbers[at + 3] = across;
    }

    function turnAndScale(at: number, angle: number, scale: number): void {
        const cos = scale * Math.cos(angle);
        const sin = scale * Math.sin(angle);
        const [a, b, c, d] = [numbers[at], numbers[at + 1], numbers[at + 2], numbers[at + 3]];
        numbers[at] = cos * a - sin * c;
        numbers[at + 1] = cos * b - sin * d;
        numbers[at + 2] = sin * a + cos * c;
        numbers[at + 3] = sin * b + cos * d;
    }
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** A leaf, by the rule that draws its side and how many steps up the stem it is, and where its tip is. The fern's own tip has the stem's rule. */
interface Leaf {
    readonly rule: number;
    readonly stepsUp: number;
    readonly x: number;
    readonly y: number;
}

interface HeldLeaf extends Leaf {
    x: number;
    y: number;
    /** How far its tip is from the visitor's hand. */
    readonly offX: number;
    readonly offY: number;
}

const GROW_MS = 30_000;
/** How many times faster it grows while the visitor holds a leaf. */
const HELD_HURRY = 15;
/** How quickly one kind of fern turns into another. */
const MORPH_MS = 500;
/** How long it keeps a shape that the visitor gave it, and how quickly it grows out of it. */
const KEEP_MS = 40_000;
const SLOW_MORPH_MS = 4000;
/** How many leaves the visitor can hold on each side. Those further up are too small. */
const LEAVES_A_SIDE = 8;
/** How long the lowest leaves can be. */
const SHORTEST_LEAF = 0.6;
const LONGEST_LEAF = 5.5;
/** How much of its size the fern keeps at each step up the stem. */
const LEAST_STEM_SCALE = 0.7;
const MOST_STEM_SCALE = 0.93;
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

/** Returns how far a place is from the line between two others. */
function findDistance(x: number, y: number, from: { readonly x: number; readonly y: number }, to: { readonly x: number; readonly y: number }): number {
    const alongX = to.x - from.x;
    const alongY = to.y - from.y;
    const part = Math.max(0, Math.min(1, ((x - from.x) * alongX + (y - from.y) * alongY) / Math.max(alongX * alongX + alongY * alongY, 1e-9)));
    return Math.hypot(x - from.x - part * alongX, y - from.y - part * alongY);
}

/** Returns the rule for a throw of the dice from 0 to 1. The way up the stem comes up most often, since most of the fern is there. */
function chooseRule(thrown: number): number {
    if (thrown < 0.02) return 0;
    if (thrown < 0.86) return STEM_RULE;
    return thrown < 0.93 ? 2 : 3;
}
