import { createLeg, findJoint, type Leg, poseLeg, UPPER_ROD_LENGTH } from './leg';

// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

/**
 * A walking machine: three pairs of legs on one crank, a third of a turn
 * apart. As the crank turns, some foot is always on the ground. It stays
 * where it is there, and the machine moves along over it. A motor turns the
 * crank, unless the visitor has hold of it.
 */
export interface WalkerModel {
    /** The legs, in pairs, the left one and then the right one. The last pair is the nearest to the visitor. */
    readonly legs: readonly Leg[];
    /** How far the crank has turned, in radians, anticlockwise. */
    readonly crankAngle: number;
    /** Where the crank's axle is: how far the machine has walked to the right, and how high it is. */
    readonly x: number;
    readonly height: number;
    /** Where feet have come down, by how far along, going round and round. The latest is at `footprintCount - 1`. */
    readonly footprints: Readonly<Float64Array>;
    readonly footprintCount: number;
    turnsPerMinute: number;
    /** How long the upper of the two rods from the crank is. */
    upperRodLength: number;
    /** Whether the visitor has hold of the crank. */
    isHeld: boolean;
    /** Turns the crank by hand, by `radians`, while the visitor holds it. */
    readonly turnBy: (radians: number) => void;
    readonly update: (deltaMs: number) => void;
}

// ---------------------------------------------------------------------------
// Factory
// ---------------------------------------------------------------------------

/** Creates the machine, standing on its feet. */
export function createWalkerModel(): WalkerModel {
    const legs = Array.from({ length: PAIR_COUNT * 2 }, createLeg);
    const footprints = new Float64Array(MOST_FOOTPRINTS).fill(Number.NEGATIVE_INFINITY);
    const wasDown = legs.map(() => true);
    let footprintCount = 0;
    let crankAngle = 0;
    let x = 0;
    let height = 0;
    let turnsPerMinute = 11;
    let upperRodLength = UPPER_ROD_LENGTH;
    let isHeld = false;
    pose();
    height = -legs[findStandingLeg()].joints[FOOT + 1];

    return {
        legs,
        get crankAngle() {
            return crankAngle;
        },
        get x() {
            return x;
        },
        get height() {
            return height;
        },
        footprints,
        get footprintCount() {
            return footprintCount;
        },
        get turnsPerMinute() {
            return turnsPerMinute;
        },
        set turnsPerMinute(value) {
            turnsPerMinute = value;
        },
        get upperRodLength() {
            return upperRodLength;
        },
        set upperRodLength(value) {
            upperRodLength = value;
            walk(0);
        },
        get isHeld() {
            return isHeld;
        },
        set isHeld(value) {
            isHeld = value;
        },
        turnBy(radians) {
            if (isHeld) turn(radians);
        },
        update(deltaMs) {
            if (!isHeld) turn((deltaMs / 60_000) * turnsPerMinute * 2 * Math.PI);
        },
    };

    /** Turns the crank a little at a time, since the foot that it stands on changes on the way. */
    function turn(radians: number): void {
        const steps = Math.ceil(Math.abs(radians) / MOST_STEP);
        for (let i = 0; i < steps; i++) walk(radians / steps);
    }

    function walk(radians: number): void {
        const standing = findStandingLeg();
        const { joints } = legs[standing];
        const footX = joints[FOOT];
        crankAngle += radians;
        pose();
        // The foot stays where it is on the ground, so the machine goes the other way
        x += footX - joints[FOOT];
        height = -legs[findStandingLeg()].joints[FOOT + 1];
        for (let i = 0; i < legs.length; i++) {
            const above = legs[i].joints[FOOT + 1] + height;
            if (wasDown[i]) wasDown[i] = above < LIFTED;
            else if (above < DOWN) {
                wasDown[i] = true;
                footprints[footprintCount % MOST_FOOTPRINTS] = x + legs[i].joints[FOOT];
                footprintCount++;
            }
        }
    }

    function pose(): void {
        for (let i = 0; i < legs.length; i++) poseLeg(legs[i], crankAngle + ((i >> 1) * 2 * Math.PI) / PAIR_COUNT, i % 2 === 1, upperRodLength);
    }

    /** Finds the leg that it stands on: the one whose foot is lowest. */
    function findStandingLeg(): number {
        let lowest = 0;
        for (let i = 1; i < legs.length; i++) if (legs[i].joints[FOOT + 1] < legs[lowest].joints[FOOT + 1]) lowest = i;
        return lowest;
    }
}

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

export const MOST_FOOTPRINTS = 48;

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

const PAIR_COUNT = 3;
const FOOT = findJoint('foot');
/** The most that the crank turns at a time, in radians. */
const MOST_STEP = 0.03;
/** How close to the ground a foot is when it's down, and how far up it has to go to come down again. */
const DOWN = 0.6;
const LIFTED = 4;
