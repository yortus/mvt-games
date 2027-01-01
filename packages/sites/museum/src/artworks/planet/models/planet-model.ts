import type { Random } from '@mvtjs/game-kit/random';

// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

/** A planet whose land is cut out of a cloud of random numbers. Which part of the cloud it's cut from makes it the world that it is. */
export interface PlanetModel {
    /** How far it has turned on its axis, and how far it's tipped toward the viewer, as angles. */
    readonly turn: number;
    readonly tip: number;
    /** Where in the cloud of numbers the world is cut from. */
    readonly place: readonly [x: number, y: number, z: number];
    /** How much of the land the sea covers, from 0 for none to 1 for nearly all. */
    seaLevel: number;
    /** How long it has been watched for, in seconds, for the weather. */
    readonly seconds: number;
    /** Whether the visitor's hand is on it. It spins on by itself once they let go. */
    isHeld: boolean;
    /** Turns it by hand, by an angle across and an angle down. */
    readonly turnBy: (across: number, down: number) => void;
    /** Moves on to another part of the cloud. The land melts from one world into the next. */
    readonly changeWorld: () => void;
    readonly update: (deltaMs: number) => void;
}

// ---------------------------------------------------------------------------
// Options
// ---------------------------------------------------------------------------

export interface PlanetModelOptions {
    readonly random: Random;
}

// ---------------------------------------------------------------------------
// Factory
// ---------------------------------------------------------------------------

export function createPlanetModel({ random }: PlanetModelOptions): PlanetModel {
    let turn = 0;
    let tip = 0.35;
    let spin = OWN_SPIN;
    let seaLevel = 0.5;
    let seconds = 0;
    let isHeld = false;
    /** How far it was turned by hand since the last tick. */
    let handTurn = 0;
    const from: Place = [random.between(0, 200), random.between(0, 200), random.between(0, 200)];
    const to: Place = [...from];
    const place: Place = [...from];
    let changeMs = CHANGE_MS;

    return {
        place,
        get turn() {
            return turn;
        },
        get tip() {
            return tip;
        },
        get seaLevel() {
            return seaLevel;
        },
        set seaLevel(value) {
            seaLevel = value;
        },
        get seconds() {
            return seconds;
        },
        get isHeld() {
            return isHeld;
        },
        set isHeld(value) {
            isHeld = value;
        },

        turnBy(across, down) {
            turn += across;
            handTurn += across;
            tip = Math.max(-MOST_TIP, Math.min(MOST_TIP, tip + down));
        },

        changeWorld() {
            for (let i = 0; i < 3; i++) {
                from[i] = place[i];
                to[i] = place[i] + random.between(1.6, 2.6) * (random.next() < 0.5 ? -1 : 1);
            }
            changeMs = 0;
        },

        update(deltaMs) {
            if (deltaMs === 0) return;
            const deltaSeconds = deltaMs / 1000;
            seconds += deltaSeconds;
            if (isHeld) spin += (handTurn / deltaSeconds - spin) * (1 - Math.exp(-deltaSeconds / 0.08));
            else {
                spin += (OWN_SPIN - spin) * (1 - Math.exp(-deltaSeconds / 1.8));
                turn += spin * deltaSeconds;
            }
            handTurn = 0;
            if (changeMs === CHANGE_MS) return;
            changeMs = Math.min(CHANGE_MS, changeMs + deltaMs);
            const share = changeMs / CHANGE_MS;
            const eased = share * share * (3 - 2 * share);
            for (let i = 0; i < 3; i++) place[i] = from[i] + (to[i] - from[i]) * eased;
        },
    };
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

type Place = [x: number, y: number, z: number];

/** How fast it turns by itself, in radians a second. */
const OWN_SPIN = 0.09;
const MOST_TIP = 1.2;
const CHANGE_MS = 4500;
