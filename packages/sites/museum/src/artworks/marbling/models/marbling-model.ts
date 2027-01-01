import { createRandom, type Random } from '@mvtjs/game-kit/random';
import { createCanvasCycle } from '../../shared';
import { MARBLING_PALETTES } from '../data';

// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

/** The most steps that a sheet can have. */
export const STEP_COUNT = 88;
/** How far a tine drags the paint beside it, as a share of the bath. */
export const TINE_FADE = 0.030;

/** How the bath can be combed. */
export const COMBS = ['Fine', 'Waves', 'Stones'] as const;

/**
 * A bath of floating paint, as the list of things that were done to it. The
 * bath is 1 wide and 1 high. A step is one of these:
 *
 * - A drop, which pushes everything outward to make room for itself.
 * - A comb, whose tines drag the paint beside them, all the same way.
 * - A wave, which moves every line of the bath along by a different amount.
 * - A stylus, which drags the paint along with it from one place to another.
 *
 * To find the colour at a place, the view undoes the steps from the last to
 * the first, until it's inside a drop.
 */
export interface MarblingModel {
    /** Three numbers for each step, and three more in `amounts`. The view's shader says what they mean for each kind. */
    readonly places: Float32Array;
    readonly amounts: Float32Array;
    /** How many steps there are so far. */
    readonly stepCount: number;
    /** How much of the pattern is still there, from 0 to 1. */
    readonly strength: number;
    paletteIndex: number;
    /** Which of `COMBS` it's combed with. */
    combIndex: number;
    /** Puts a stylus into the bath, moves it, and lifts it out. */
    readonly putIn: (x: number, y: number) => void;
    readonly moveTo: (x: number, y: number) => void;
    readonly liftOut: () => void;
    /** Lifts the pattern off with a sheet of paper, and starts again. */
    readonly startNew: () => void;
    readonly update: (deltaMs: number) => void;
}

// ---------------------------------------------------------------------------
// Options
// ---------------------------------------------------------------------------

export interface MarblingModelOptions {
    readonly random: Random;
}

// ---------------------------------------------------------------------------
// Factory
// ---------------------------------------------------------------------------

export function createMarblingModel({ random }: MarblingModelOptions): MarblingModel {
    const places = new Float32Array(STEP_COUNT * 3);
    const amounts = new Float32Array(STEP_COUNT * 3);
    /** What will be done to this sheet, unless the visitor does something else. */
    let plan: readonly Step[] = [];
    let planSeconds = 0;
    let planSeed = random.nextIndex(1e9);
    /** The next step of the plan, and when it starts. */
    let nextPlanned = 0;
    let nextStart = 0;
    /** The step being done, which grows until it's whole. */
    let growing: { readonly at: number; readonly step: Step; readonly start: number } | undefined;
    let stepCount = 0;
    let paletteIndex = random.nextIndex(MARBLING_PALETTES.length);
    let combIndex = 0;
    let stylus: { fromX: number; fromY: number; x: number; y: number; at: number } | undefined;
    const cycle = createCanvasCycle({
        paintSeconds: 44, restSeconds: 24, startProgress: 0.55,
        onBlank: () => {
            planSeed = random.nextIndex(1e9);
            startSheet();
        },
    });
    startSheet();

    return {
        places,
        amounts,
        get stepCount() {
            return stepCount;
        },
        get strength() {
            return cycle.strength;
        },
        get paletteIndex() {
            return paletteIndex;
        },
        set paletteIndex(value) {
            paletteIndex = value;
        },
        get combIndex() {
            return combIndex;
        },
        set combIndex(value) {
            combIndex = value;
            startSheet();
        },

        putIn(x, y) {
            stylus = { fromX: x, fromY: y, x, y, at: -1 };
        },

        moveTo(x, y) {
            if (stylus === undefined) return;
            const [alongX, alongY] = [stylus.x - stylus.fromX, stylus.y - stylus.fromY];
            const [moveX, moveY] = [x - stylus.x, y - stylus.y];
            const move = Math.hypot(moveX, moveY);
            if (move < 0.006) return;
            const along = Math.hypot(alongX, alongY);
            // A line that turns, or grows long, is a new step
            const isTurning = along > 0.03 && alongX * moveX + alongY * moveY < 0.93 * along * move;
            if (stylus.at < 0 || isTurning || along > 0.3) {
                if (stepCount === STEP_COUNT) {
                    // The bath can't hold any more, so it's time to lift the sheet
                    stylus = undefined;
                    cycle.startNew();
                    return;
                }
                stylus = { fromX: stylus.x, fromY: stylus.y, x: stylus.x, y: stylus.y, at: stepCount++ };
            }
            stylus.x = x;
            stylus.y = y;
            writeStep(stylus.at, { kind: 'stylus', place: [stylus.fromX, stylus.fromY, 0], amount: [x - stylus.fromX, y - stylus.fromY], seconds: 0 }, 1);
        },

        liftOut() {
            stylus = undefined;
        },
        startNew: cycle.startNew,

        update(deltaMs) {
            cycle.update(deltaMs);
            follow();
        },
    };

    function startSheet(): void {
        plan = planSteps(createRandom({ seed: planSeed }), combIndex);
        planSeconds = plan.reduce((sum, { seconds }) => sum + seconds, 0);
        nextPlanned = 0;
        nextStart = 0;
        stepCount = 0;
        growing = undefined;
        stylus = undefined;
        follow();
    }

    /** Does as much of the plan as it's time for. */
    function follow(): void {
        const now = cycle.progress * planSeconds;
        while (nextPlanned <= plan.length) {
            if (growing !== undefined) {
                const { at, step, start } = growing;
                const share = Math.min(1, (now - start) / step.seconds);
                writeStep(at, step, share * share * (3 - 2 * share));
                if (share < 1) return;
                growing = undefined;
            }
            if (nextPlanned === plan.length || stepCount === STEP_COUNT) return;
            const step = plan[nextPlanned];
            growing = { at: stepCount++, step, start: nextStart };
            nextStart += step.seconds;
            nextPlanned++;
        }
    }

    /** Writes a step's numbers, where `share` is how much of it is done. */
    function writeStep(at: number, { kind, place, amount }: Step, share: number): void {
        for (let i = 0; i < 3; i++) places[at * 3 + i] = place[i];
        amounts[at * 3] = STEP_KINDS.indexOf(kind);
        amounts[at * 3 + 1] = amount[0];
        amounts[at * 3 + 2] = amount[1];
        // A drop spreads evenly, so its area grows steadily
        if (kind === 'drop') places[at * 3 + 2] = place[2] * Math.sqrt(share);
        else if (kind !== 'stylus') amounts[at * 3 + 1] = amount[0] * share;
    }
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

type StepKind = 'drop' | 'comb' | 'wave' | 'stylus';

/** In the order of the numbers that the shader knows them by. */
const STEP_KINDS: readonly StepKind[] = ['drop', 'comb', 'wave', 'stylus'];

interface Step {
    readonly kind: StepKind;
    /**
     * A drop's middle and radius. A comb's direction, where its first tine
     * is, and the space between them. A wave's direction, its place, and its
     * length. Where a stylus went in.
     */
    readonly place: readonly [number, number, number];
    /** Which paint a drop is. How far a comb, a wave or a stylus moves the paint. */
    readonly amount: readonly [number, number];
    readonly seconds: number;
}

function planSteps(random: Random, combIndex: number): Step[] {
    const steps: Step[] = [];
    // Broad drops first, which the later ones squeeze into veins, and small ones on top
    for (let i = 0; i < DROP_COUNT; i++) {
        const share = i / DROP_COUNT;
        const radius = share < 0.35 ? random.between(0.13, 0.21) : share < 0.75 ? random.between(0.075, 0.13) : random.between(0.030, 0.065);
        steps.push({ kind: 'drop', place: [random.between(0.02, 0.98), random.between(0.02, 0.98), radius], amount: [i % 5, 0], seconds: 0.55 });
    }
    const comb = (angle: number, space: number, amount: number): Step => (
        { kind: 'comb', place: [angle, random.between(0, space), space], amount: [amount, 0], seconds: 3.2 }
    );
    const wave = (angle: number, length: number, amount: number): Step => (
        { kind: 'wave', place: [angle, random.between(0, length), length], amount: [amount, 0], seconds: 3.2 }
    );
    if (combIndex === 0) {
        // Up and down with a wide comb, and then once across with a fine one
        steps.push(comb(Math.PI / 2, 0.125, 0.30), comb(-Math.PI / 2, 0.125, 0.30), comb(0, 0.054, 0.120));
    }
    else if (combIndex === 1) steps.push(comb(0, 0.110, 0.24), wave(Math.PI / 2, 0.40, 0.075), wave(0, 0.27, 0.045));
    return steps;
}

const DROP_COUNT = 46;
