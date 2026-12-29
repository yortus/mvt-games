// ---------------------------------------------------------------------------
// Function
// ---------------------------------------------------------------------------

/** How many joints of the walker have a light on them: a head, and then six on each side. */
export const JOINT_COUNT = 13;

/**
 * Works out where each joint of someone walking on the spot is, part way
 * through two of their steps (`stride`, from 0 to 1). It writes x, y and z
 * for each one to `joints`, in heights of the walker. They face +x, y is up
 * from the ground, and z is to their right.
 */
export function placeJoints(joints: Float32Array, stride: number): void {
    // The foot that's lower is on the ground, which decides how high the hips are
    const hipHeight = Math.max(findLegReach(stride), findLegReach(stride + 0.5));
    const lean = 0.012;
    placeJoint(joints, 0, lean + 0.02, hipHeight + HIP_TO_HEAD, 0);
    for (let side = 0; side < 2; side++) {
        const out = side === 0 ? -1 : 1;
        const phase = stride + side * 0.5;
        const first = 1 + side * 6;
        // The shoulders turn one way as the hips turn the other
        const sway = Math.cos(phase * 2 * Math.PI);
        const shoulderX = lean - 0.02 * sway;
        const shoulderY = hipHeight + HIP_TO_SHOULDER;
        const armAngle = -0.42 * sway - 0.05;
        const elbowX = shoulderX + UPPER_ARM * Math.sin(armAngle);
        const elbowY = shoulderY - UPPER_ARM * Math.cos(armAngle);
        const foreArmAngle = armAngle + 0.38 - 0.18 * sway;
        placeJoint(joints, first, shoulderX, shoulderY, out * SHOULDER_WIDTH);
        placeJoint(joints, first + 1, elbowX, elbowY, out * (SHOULDER_WIDTH + 0.02));
        placeJoint(joints, first + 2, elbowX + FOREARM * Math.sin(foreArmAngle), elbowY - FOREARM * Math.cos(foreArmAngle), out * (SHOULDER_WIDTH + 0.01));
        const hipX = 0.015 * sway;
        const thigh = findThighAngle(phase);
        const shin = thigh - findKneeBend(phase);
        const kneeX = hipX + THIGH * Math.sin(thigh);
        const kneeY = hipHeight - THIGH * Math.cos(thigh);
        placeJoint(joints, first + 3, hipX, hipHeight, out * HIP_WIDTH);
        placeJoint(joints, first + 4, kneeX, kneeY, out * HIP_WIDTH * 0.95);
        placeJoint(joints, first + 5, kneeX + SHIN * Math.sin(shin), kneeY - SHIN * Math.cos(shin), out * HIP_WIDTH * 0.8);
    }
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

// Lengths, in heights of the walker
const THIGH = 0.245;
const SHIN = 0.246;
const UPPER_ARM = 0.17;
const FOREARM = 0.15;
const SHOULDER_WIDTH = 0.115;
const HIP_WIDTH = 0.062;
const HIP_TO_SHOULDER = 0.29;
const HIP_TO_HEAD = 0.42;

function placeJoint(joints: Float32Array, joint: number, x: number, y: number, z: number): void {
    joints[joint * 3] = x;
    joints[joint * 3 + 1] = y;
    joints[joint * 3 + 2] = z;
}

/** Returns how far forward the thigh swings, in radians. The heel lands at a phase of 0. */
function findThighAngle(phase: number): number {
    return 0.10 + 0.40 * Math.cos(phase * 2 * Math.PI);
}

/** Returns how far the knee bends: a little as the foot takes the weight, and a lot as the leg swings through. */
function findKneeBend(phase: number): number {
    return 0.07 + 0.24 * findBump(phase - 0.14, 0.08) + 1.02 * findBump(phase - 0.72, 0.11);
}

/** Returns how far below the hip the ankle is. */
function findLegReach(phase: number): number {
    const thigh = findThighAngle(phase);
    return THIGH * Math.cos(thigh) + SHIN * Math.cos(thigh - findKneeBend(phase));
}

/** Returns a smooth bump that's 1 at 0 and comes round once for each whole number. */
function findBump(from: number, width: number): number {
    const off = (from - Math.round(from)) / width;
    return Math.exp(-0.5 * off * off);
}
