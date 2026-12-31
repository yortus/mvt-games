import type { Random } from '@mvtjs/game-kit/random';

// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

/**
 * A pin tumbler lock, cut open along its middle, and four keys, one of which
 * fits it. The barrel turns inside the lock's body, and pins hold it. Each
 * pin is in two parts, and a spring presses it down onto the key. The barrel
 * turns only when the gap in every pin is level with the barrel's edge.
 *
 * Lengths are in units of the distance from one pin to the next. The key
 * comes in from the left, and how far in it is runs from 0, clear of the
 * lock, to `FULLY_IN`. Heights are from the bottom of the key.
 */
export interface LockModel {
    readonly keys: readonly Key[];
    /** The lower part of each pin, by how long it is. */
    readonly lowerPins: readonly number[];
    /** How high each pin's foot is, on the key or at the bottom of its hole. */
    readonly pinHeights: readonly number[];
    /** Whether each pin's gap is level with the barrel's edge. */
    readonly isLevelAt: (pin: number) => boolean;
    /** The key that's in the lock, or on its way in or out. */
    readonly keyIndex: number;
    readonly keyIn: number;
    /** How far the barrel has turned, in radians. */
    readonly turn: number;
    /** Whether it has turned as far as it goes, and the bolt is back. */
    readonly isOpen: boolean;
    /** How many times a pin has dropped into a notch, and how many times the barrel has stopped short, or opened. */
    readonly dropCount: number;
    readonly stopCount: number;
    readonly openCount: number;
    /** Takes out the key that's in the lock, puts this one in, and tries to turn it. */
    readonly tryKey: (index: number) => void;
    /** Takes hold of the key, to move it by hand. */
    readonly takeKey: () => void;
    /** Moves the key that's held, by how far in it should be. A key that's turned has to be turned back first, which this does. */
    readonly slideKeyTo: (keyIn: number) => void;
    /** Lets go of it, and leaves it where it is. */
    readonly letGo: () => void;
    /** Turns the key, or turns it back. */
    readonly turnKey: () => void;
    readonly update: (deltaMs: number) => void;
}

export interface Key {
    /** How high the bottom of each notch is, from the one nearest the bow. */
    readonly notches: readonly number[];
}

// ---------------------------------------------------------------------------
// Options
// ---------------------------------------------------------------------------

export interface LockModelOptions {
    readonly random: Random;
}

// ---------------------------------------------------------------------------
// Factory
// ---------------------------------------------------------------------------

/** Creates the lock, with a key on its way in that doesn't fit. */
export function createLockModel({ random }: LockModelOptions): LockModel {
    const keys = cutKeys(random);
    const fitting = 1 + random.nextIndex(KEY_COUNT - 1);
    // The pins were cut to suit the key that fits
    const lowerPins = keys[fitting].notches.map((notch) => BARREL_EDGE - notch);
    const pinHeights = lowerPins.map(() => PIN_REST);
    let keyIndex = 0;
    let nextKey: number | undefined;
    let keyIn = 0;
    let turn = 0;
    let isHeld = false;
    let slideTo = 0;
    let isTurning = false;
    /** How long it waits before it turns the key that it has put in, or turns it back. */
    let waitMs = 0;
    let isWaitingToTurn = false;
    let dropCount = 0;
    let stopCount = 0;
    let openCount = 0;
    tryKey(0);

    return {
        keys,
        lowerPins,
        pinHeights,
        isLevelAt,
        get keyIndex() {
            return keyIndex;
        },
        get keyIn() {
            return keyIn;
        },
        get turn() {
            return turn;
        },
        get isOpen() {
            return turn === OPEN_TURN;
        },
        get dropCount() {
            return dropCount;
        },
        get stopCount() {
            return stopCount;
        },
        get openCount() {
            return openCount;
        },
        tryKey,
        takeKey() {
            isHeld = true;
            nextKey = undefined;
            isWaitingToTurn = false;
            isTurning = false;
            slideTo = keyIn;
        },
        slideKeyTo(value) {
            if (isHeld) slideTo = Math.min(FULLY_IN, Math.max(0, value));
        },
        letGo() {
            isHeld = false;
            slideTo = keyIn;
        },
        turnKey() {
            nextKey = undefined;
            if (turn > 0 && isTurning) isTurning = false;
            else if (keyIn === FULLY_IN) isTurning = true;
            else {
                slideTo = FULLY_IN;
                isWaitingToTurn = true;
                waitMs = BEFORE_TURNING_MS;
            }
        },
        update(deltaMs) {
            turnBarrel(deltaMs);
            // The barrel holds the key while it's turned
            if (turn > 0) return;
            slideKey(deltaMs);
            if (nextKey !== undefined && keyIn === 0) {
                keyIndex = nextKey;
                nextKey = undefined;
                slideTo = FULLY_IN;
            }
            if (!isWaitingToTurn || keyIn < FULLY_IN || nextKey !== undefined) return;
            waitMs -= deltaMs;
            if (waitMs > 0) return;
            isWaitingToTurn = false;
            isTurning = true;
        },
    };

    function tryKey(index: number): void {
        isHeld = false;
        isTurning = false;
        isWaitingToTurn = true;
        waitMs = BEFORE_TURNING_MS;
        nextKey = index === keyIndex ? undefined : index;
        slideTo = index === keyIndex ? FULLY_IN : 0;
    }

    function slideKey(deltaMs: number): void {
        const most = (isHeld ? HAND_SPEED : SLIDE_SPEED) * deltaMs;
        const from = keyIn;
        keyIn += Math.min(most, Math.max(-most, slideTo - keyIn));
        if (keyIn === from) return;
        const { notches } = keys[keyIndex];
        for (let i = 0; i < pinHeights.length; i++) {
            const wasInNotch = isInNotch(from, i);
            pinHeights[i] = Math.max(PIN_REST, findKeyTop(notches, findPlaceOnKey(keyIn, i)));
            if (!wasInNotch && isInNotch(keyIn, i)) dropCount++;
        }
    }

    function turnBarrel(deltaMs: number): void {
        const change = (deltaMs / TURN_MS) * OPEN_TURN;
        if (!isTurning) {
            turn = Math.max(0, turn - change);
            return;
        }
        // A pin that's across the barrel's edge lets it move by only as much as there's play in the lock
        const most = pinHeights.every((_, pin) => isLevelAt(pin)) ? OPEN_TURN : PLAY;
        if (turn < most && turn + change >= most) {
            if (most === OPEN_TURN) openCount++;
            else stopCount++;
        }
        turn = Math.min(most, turn + change);
        if (most === PLAY && turn === PLAY) isTurning = false;
    }

    function isLevelAt(pin: number): boolean {
        return Math.abs(pinHeights[pin] + lowerPins[pin] - BARREL_EDGE) < LEVEL_ENOUGH;
    }
}

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

export const PIN_COUNT = 5;
export const KEY_COUNT = 4;
/** How far in the key goes, from where its tip just touches the lock's face, to where every pin is over its own notch. */
export const FULLY_IN = 7;
/** How far the first pin is from the lock's face. */
export const FIRST_PIN = 1.4;
/** How long the part of the key is that goes into the lock. */
export const BLADE_LENGTH = FULLY_IN;
/** How high the barrel's edge is, and the key's top where nothing is cut away. */
export const BARREL_EDGE = 2.3;
export const BLADE_HEIGHT = 1.5;
/** How high a pin's foot is when there's no key under it. */
export const PIN_REST = 0.35;
/** How far the barrel turns to open the lock: a quarter of the way round. */
export const OPEN_TURN = Math.PI / 2;

/** Returns how high the key's top is, by how far along the blade from the bow. It slopes up between the notches, and down at the tip. */
export function findKeyTop(notches: readonly number[], place: number): number {
    if (place > BLADE_LENGTH) return 0;
    let top = Math.min(BLADE_HEIGHT, 0.45 + (BLADE_LENGTH - place) * SLOPE);
    for (let i = 0; i < notches.length; i++) top = Math.min(top, notches[i] + Math.max(0, Math.abs(place - FIRST_PIN - i) - NOTCH_HALF_WIDTH) * SLOPE);
    return top;
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

const NOTCH_HALF_WIDTH = 0.13;
const SLOPE = 1.35;
/** The depths that a notch can be cut to. */
const DEEPEST_NOTCH = 0.5;
const NOTCH_STEP = 0.2;
const DEPTH_COUNT = 5;
const LEVEL_ENOUGH = 0.02;
const PLAY = 0.07;
const TURN_MS = 700;
const BEFORE_TURNING_MS = 450;
/** How quickly a key slides, in a millisecond, by itself and at most by hand. */
const SLIDE_SPEED = 0.0055;
const HAND_SPEED = 0.03;

/** Returns which place on the key is under a pin. */
function findPlaceOnKey(keyIn: number, pin: number): number {
    return FIRST_PIN + pin + FULLY_IN - keyIn;
}

/** Whether one of the key's notches is under a pin. */
function isInNotch(keyIn: number, pin: number): boolean {
    const place = findPlaceOnKey(keyIn, pin) - FIRST_PIN;
    return place < PIN_COUNT - 0.5 && Math.abs(place - Math.round(place)) < NOTCH_HALF_WIDTH;
}

/** Cuts the keys, so that any two differ at two pins or more. */
function cutKeys(random: Random): Key[] {
    const depths: number[][] = [];
    while (depths.length < KEY_COUNT) {
        const next = Array.from({ length: PIN_COUNT }, () => random.nextIndex(DEPTH_COUNT));
        const isPlain = next.every((depth, i) => i === 0 || Math.abs(depth - next[i - 1]) < 2);
        if (!isPlain && depths.every((other) => other.filter((depth, i) => depth !== next[i]).length >= 2)) depths.push(next);
    }
    return depths.map((each) => ({ notches: each.map((depth) => DEEPEST_NOTCH + depth * NOTCH_STEP) }));
}
