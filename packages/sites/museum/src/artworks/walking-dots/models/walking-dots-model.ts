import type { Random } from '@mvtjs/game-kit/random';
import { JOINT_COUNT, placeJoints } from './place-joints';

// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

export { JOINT_COUNT };

/** How the dots are set out. Scrambled, each one moves just as it did, but from another place. */
export type DotArrangement = 'walking' | 'upside-down' | 'scrambled';

export const DOT_ARRANGEMENTS: readonly DotArrangement[] = ['walking', 'upside-down', 'scrambled'];

/**
 * Someone who walks on the spot in the dark, with a light on each joint. They
 * turn slowly, so that they're seen from every side, and the visitor can turn
 * them.
 */
export interface WalkingDotsModel {
    arrangement: DotArrangement;
    /** How fast they walk, where 1 is at an easy pace and 0 is standing still. */
    speed: number;
    /** Where each light is, as x, y and z one after another, in heights of the walker from the middle of the picture. They're seen from +z, with y up. */
    readonly dots: Float32Array;
    /** Stops them turning, for the visitor to turn them. They walk on. */
    readonly hold: () => void;
    readonly turnBy: (radians: number) => void;
    readonly release: () => void;
    readonly update: (deltaMs: number) => void;
}

// ---------------------------------------------------------------------------
// Options
// ---------------------------------------------------------------------------

export interface WalkingDotsModelOptions {
    readonly random: Random;
}

// ---------------------------------------------------------------------------
// Factory
// ---------------------------------------------------------------------------

export function createWalkingDotsModel({ random }: WalkingDotsModelOptions): WalkingDotsModel {
    const joints = new Float32Array(JOINT_COUNT * 3);
    const dots = new Float32Array(JOINT_COUNT * 3);
    /** Where each dot goes when they're scrambled, from where it was. */
    const scatter = Float32Array.from({ length: JOINT_COUNT * 3 }, (_, i) => random.between(-1, 1) * (i % 3 === 1 ? 0.5 : 0.3));
    /** Where each joint is on average, which the scattered dots move round. */
    const middles = findMiddles(joints);
    let stride = random.next();
    let turn = random.between(-0.9, -0.3);
    let isHeld = false;
    let arrangement: DotArrangement = 'walking';

    const model: WalkingDotsModel = {
        get arrangement() {
            return arrangement;
        },
        set arrangement(value) {
            arrangement = value;
            placeDots();
        },
        speed: 1,
        dots,

        hold() {
            isHeld = true;
        },

        turnBy(radians) {
            turn += radians;
            placeDots();
        },

        release() {
            isHeld = false;
        },

        update(deltaMs) {
            stride = (stride + (deltaMs * model.speed) / STRIDE_MS) % 1;
            if (!isHeld) turn = (turn + (deltaMs / TURN_MS) * 2 * Math.PI) % (2 * Math.PI);
            placeDots();
        },
    };
    placeDots();
    return model;

    function placeDots(): void {
        placeJoints(joints, stride);
        const cos = Math.cos(turn);
        const sin = Math.sin(turn);
        const up = arrangement === 'upside-down' ? -1 : 1;
        for (let i = 0; i < joints.length; i += 3) {
            let x = joints[i];
            let y = joints[i + 1] - MIDDLE_HEIGHT;
            let z = joints[i + 2];
            if (arrangement === 'scrambled') {
                x += scatter[i] - middles[i];
                y += scatter[i + 1] * 0.8 - (middles[i + 1] - MIDDLE_HEIGHT);
                z += scatter[i + 2] - middles[i + 2];
            }
            dots[i] = cos * x + sin * z;
            dots[i + 1] = up * y;
            dots[i + 2] = cos * z - sin * x;
        }
    }
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** How long two steps take, and how long the walker takes to turn right round. */
const STRIDE_MS = 1250;
const TURN_MS = 70_000;
/** Half way up the walker. */
const MIDDLE_HEIGHT = 0.47;

function findMiddles(joints: Float32Array): Float32Array {
    const middles = new Float32Array(joints.length);
    const steps = 24;
    for (let step = 0; step < steps; step++) {
        placeJoints(joints, step / steps);
        for (let i = 0; i < joints.length; i++) middles[i] += joints[i] / steps;
    }
    return middles;
}
