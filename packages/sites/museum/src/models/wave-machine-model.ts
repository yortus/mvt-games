// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

/**
 * A row of rods fixed across a thin wire, as on John Shive's wave machine.
 * A rod that tips twists the wire, which tips the next rod, so a wave goes
 * along the row. The far end is clamped, and turns a wave upside down as it
 * sends it back. The near end is free, and sends it back the way it came.
 *
 * The visitor can take hold of any rod and tip it. Once they've left the row
 * alone for a while, a gentle push at the free end starts a wave by itself.
 */
export interface WaveMachineModel {
    /** How far each rod has tipped, in radians, with the end toward the visitor up for more than 0. The first is at the free end. */
    readonly angles: Readonly<Float64Array>;
    /** The rod that the visitor holds, or undefined. */
    readonly heldRod: number | undefined;
    /** Whether the visitor has ever tipped a rod. */
    readonly hasBeenTipped: boolean;
    /** Takes hold of a rod, where it is now. */
    readonly hold: (rod: number) => void;
    /** Tips the rod that's held, by `radians`. */
    readonly tipBy: (radians: number) => void;
    readonly letGo: () => void;
    readonly update: (deltaMs: number) => void;
}

// ---------------------------------------------------------------------------
// Factory
// ---------------------------------------------------------------------------

/** Creates the row, at rest, with its first wave about to start. */
export function createWaveMachineModel(): WaveMachineModel {
    const angles = new Float64Array(ROD_COUNT);
    const speeds = new Float64Array(ROD_COUNT);
    let heldRod: number | undefined;
    let heldAngle = 0;
    let hasBeenTipped = false;
    /** How long it is until the next push, or since it began, for less than 0. */
    let untilPushMs = 500;
    /** How far the free end had tipped as the push began. */
    let pushedFrom = 0;

    return {
        angles,
        get heldRod() {
            return heldRod;
        },
        get hasBeenTipped() {
            return hasBeenTipped;
        },
        hold(rod) {
            heldRod = Math.min(ROD_COUNT - 1, Math.max(0, rod));
            heldAngle = angles[heldRod];
        },
        tipBy(radians) {
            if (heldRod === undefined) return;
            hasBeenTipped = true;
            heldAngle = Math.min(MOST_TIP, Math.max(-MOST_TIP, heldAngle + radians));
        },
        letGo() {
            heldRod = undefined;
        },
        update(deltaMs) {
            if (deltaMs === 0) return;
            const steps = Math.ceil(deltaMs / STEP_MS);
            const stepMs = deltaMs / steps;
            const fromAngle = heldRod === undefined ? 0 : angles[heldRod];
            for (let step = 1; step <= steps; step++) {
                if (heldRod === undefined) untilPushMs -= stepMs;
                else untilPushMs = LEFT_ALONE_MS;
                advance(stepMs / 1000);
                if (heldRod !== undefined) {
                    // The hand moves it a little of the way in each step, so that the wave it makes is smooth
                    angles[heldRod] = fromAngle + ((heldAngle - fromAngle) * step) / steps;
                    speeds[heldRod] = 0;
                }
                else if (untilPushMs < 0) push();
                else pushedFrom = angles[0];
            }
        },
    };

    /** Each rod is turned by the twist in the wire on both sides of it. */
    function advance(seconds: number): void {
        for (let i = 0; i < ROD_COUNT; i++) {
            const before = i === 0 ? angles[0] : angles[i - 1];
            // The clamp holds the wire level beyond the last rod
            const after = i === ROD_COUNT - 1 ? 0 : angles[i + 1];
            speeds[i] += (WIRE * (before + after - 2 * angles[i]) - DRAG * speeds[i]) * seconds;
        }
        for (let i = 0; i < ROD_COUNT; i++) angles[i] += speeds[i] * seconds;
    }

    /** Tips the free end up and back down again. */
    function push(): void {
        const part = Math.min(1, -untilPushMs / PUSH_MS);
        angles[0] = PUSH_TIP * Math.sin(Math.PI * part) ** 2 + pushedFrom * (1 - part);
        speeds[0] = 0;
        if (part === 1) untilPushMs = BETWEEN_PUSHES_MS;
    }
}

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

export const ROD_COUNT = 61;
/** The furthest that a visitor can tip a rod. */
export const MOST_TIP = 0.75;

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** How strongly the wire turns a rod back, for each radian of twist. A wave passes the square root of this many rods in a second. */
const WIRE = 620;
/** How quickly the rods come to rest, as a share of their speed a second. */
const DRAG = 0.22;
const STEP_MS = 4;
const LEFT_ALONE_MS = 6000;
const BETWEEN_PUSHES_MS = 9000;
const PUSH_MS = 520;
const PUSH_TIP = 0.5;
