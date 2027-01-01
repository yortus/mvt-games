// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

/** How many times slower than a real television it can run. */
export const SLOWINGS = [2000, 200, 30, 1] as const;
/** How many lines the beam crosses from one picture to the next, and how many of them are on the screen. For the rest, it's on its way back to the top. */
export const LINE_COUNT = 262;
export const LINES_SHOWN = 200;
/** The stains that a magnet leaves are kept for this many places on the screen. */
export const STAIN_COLUMNS = 40;
export const STAIN_ROWS = 30;

/** A television with a glass tube, whose beam draws the picture a line at a time, slowly enough to watch. A magnet bends the beam, and leaves a stain. */
export interface BeamModel {
    /** Which of `SLOWINGS` it runs at. */
    slowingIndex: number;
    /** Where the beam is, in lines from the top. The part after the whole number is how far it is along the line. */
    readonly beamLine: number;
    /** How much time has passed in the picture, which is slowed as much as the beam is. */
    readonly sceneMs: number;
    /** Where the magnet is, from 0 to 1 across the screen and down it, and how strongly it pulls, from 0 to 1. */
    readonly magnetX: number;
    readonly magnetY: number;
    readonly pull: number;
    /** How stained each place is, from 0 to 1, a row at a time from the top. */
    readonly stains: Float32Array;
    /** Goes up when the stains change. */
    readonly stainVersion: number;
    /** How much the picture is shaking as its stains are cleared, from 0 to 1, and how long that has lasted. */
    readonly shake: number;
    readonly shakeMs: number;
    readonly holdMagnet: (x: number, y: number) => void;
    readonly takeMagnetAway: () => void;
    /** Clears the stains by shaking them out, as a real set does when it's switched on. */
    readonly clearStains: () => void;
    readonly update: (deltaMs: number) => void;
}

// ---------------------------------------------------------------------------
// Factory
// ---------------------------------------------------------------------------

export function createBeamModel(): BeamModel {
    const stains = new Float32Array(STAIN_COLUMNS * STAIN_ROWS);
    let slowingIndex = 0;
    /** The visitor finds the beam part of the way down. */
    let beamLine = LINES_SHOWN * 0.3;
    let sceneMs = 0;
    let magnetX = 0.5;
    let magnetY = 0.5;
    let isMagnetHeld = false;
    let pull = 0;
    let stainVersion = 0;
    let stainDueMs = 0;
    let shakeMs = SHAKE_MS;

    return {
        get slowingIndex() {
            return slowingIndex;
        },
        set slowingIndex(value) {
            slowingIndex = value;
        },
        get beamLine() {
            return beamLine;
        },
        get sceneMs() {
            return sceneMs;
        },
        get magnetX() {
            return magnetX;
        },
        get magnetY() {
            return magnetY;
        },
        get pull() {
            return pull;
        },
        stains,
        get stainVersion() {
            return stainVersion;
        },
        get shake() {
            return (1 - shakeMs / SHAKE_MS) ** 2;
        },
        get shakeMs() {
            return shakeMs;
        },
        holdMagnet(x, y) {
            isMagnetHeld = true;
            magnetX = x;
            magnetY = y;
        },
        takeMagnetAway() {
            isMagnetHeld = false;
        },
        clearStains() {
            shakeMs = 0;
        },

        update(deltaMs) {
            const slowed = deltaMs / SLOWINGS[slowingIndex];
            sceneMs += slowed;
            beamLine = (beamLine + slowed * LINES_PER_MS) % LINE_COUNT;
            const pullTo = isMagnetHeld ? 1 : 0;
            pull += (pullTo - pull) * (1 - Math.exp(-deltaMs / PULL_MS));
            shakeMs = Math.min(SHAKE_MS, shakeMs + deltaMs);
            for (stainDueMs += deltaMs; stainDueMs >= STAIN_STEP_MS; stainDueMs -= STAIN_STEP_MS) changeStains();
        },
    };

    /** Stains the screen round the magnet, and lets every stain wear off, quickly while the picture shakes. */
    function changeStains(): void {
        const keep = shakeMs < SHAKE_MS ? KEEP_SHAKEN : KEEP;
        let hasChanged = false;
        for (let row = 0; row < STAIN_ROWS; row++) {
            for (let column = 0; column < STAIN_COLUMNS; column++) {
                const place = row * STAIN_COLUMNS + column;
                const before = stains[place];
                let stain = before * keep;
                if (isMagnetHeld) {
                    const across = (column + 0.5) / STAIN_COLUMNS - magnetX;
                    // The screen is three quarters as tall as it's wide
                    const down = ((row + 0.5) / STAIN_ROWS - magnetY) * 0.75;
                    stain = Math.max(stain, Math.min(before + STAIN_STEP, Math.exp(-(across * across + down * down) / STAIN_REACH ** 2)));
                }
                stains[place] = stain < 0.002 ? 0 : stain;
                if (stains[place] !== before) hasChanged = true;
            }
        }
        if (hasChanged) stainVersion++;
    }
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** A real set draws just under sixty pictures a second. */
const LINES_PER_MS = 15.734;
/** How long the magnet takes to bend the picture, and to let it go. */
const PULL_MS = 180;
const SHAKE_MS = 1600;
const STAIN_STEP_MS = 50;
/** How much a stain can grow in a step, and how far across the screen it reaches. */
const STAIN_STEP = 0.06;
const STAIN_REACH = 0.15;
/** How much of a stain is left after a step. Without help, most of one is gone in a minute. */
const KEEP = 0.998;
const KEEP_SHAKEN = 0.86;
