// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

/**
 * One of the machine's legs, as Theo Jansen designed it. A crank pushes two
 * long rods, and everything else is hinged, so the crank's angle decides
 * where every joint is. Lengths are in Jansen's own units. The crank's axle
 * is at (0, 0), and y points up.
 */
export interface Leg {
    /** Each joint's x and y, one after another, in the order of `JOINTS`. */
    readonly joints: Float64Array;
}

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

/** What each joint is: where the crank holds the rods, the fixed hinge on the frame, the top and the outside of the upper triangle, the top and the outside of the lower one, and the foot. */
export const JOINTS = ['crank', 'hinge', 'top', 'outside', 'knee', 'ankle', 'foot'] as const;
export type Joint = (typeof JOINTS)[number];

/** How long the crank is. */
export const CRANK_LENGTH = 15;
/** The length that Jansen chose for the upper of the two long rods. */
export const UPPER_ROD_LENGTH = 50;

// ---------------------------------------------------------------------------
// Functions
// ---------------------------------------------------------------------------

export function createLeg(): Leg {
    return { joints: new Float64Array(JOINTS.length * 2) };
}

/** Returns where a joint's x is in a leg's `joints`. Its y is the one after. */
export function findJoint(joint: Joint): number {
    return JOINTS.indexOf(joint) * 2;
}

/** Moves a leg's joints to where the crank puts them. A leg on the right is the mirror image of one on the left. */
export function poseLeg({ joints }: Leg, crankAngle: number, isOnRight: boolean, upperRodLength: number): void {
    // It's worked out for a leg on the left, whose crank goes the other way when it's a mirror image
    const angle = isOnRight ? Math.PI - crankAngle : crankAngle;
    joints[CRANK] = CRANK_LENGTH * Math.cos(angle);
    joints[CRANK + 1] = CRANK_LENGTH * Math.sin(angle);
    joints[HINGE] = -38;
    joints[HINGE + 1] = -7.8;
    join(joints, TOP, HINGE, 41.5, CRANK, upperRodLength);
    join(joints, KNEE, CRANK, 61.9, HINGE, 39.3);
    join(joints, OUTSIDE, HINGE, 40.1, TOP, 55.8);
    join(joints, ANKLE, KNEE, 36.7, OUTSIDE, 39.4);
    join(joints, FOOT, KNEE, 49, ANKLE, 65.7);
    if (isOnRight) for (let i = 0; i < joints.length; i += 2) joints[i] = -joints[i];
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

const [CRANK, HINGE, TOP, OUTSIDE, KNEE, ANKLE, FOOT] = JOINTS.map((joint) => findJoint(joint));

/**
 * Puts a joint where two rods meet, by the joints at their other ends. They
 * could meet on either side of the line between those, and this is the side on
 * the left, going from the first to the second. If they're too short to meet,
 * it's put between them.
 */
function join(joints: Float64Array, at: number, first: number, firstLength: number, second: number, secondLength: number): void {
    const fromX = joints[first];
    const fromY = joints[first + 1];
    const alongX = joints[second] - fromX;
    const alongY = joints[second + 1] - fromY;
    const apart = Math.hypot(alongX, alongY);
    const along = (firstLength ** 2 - secondLength ** 2 + apart ** 2) / (2 * apart);
    const aside = Math.sqrt(Math.max(0, firstLength ** 2 - along ** 2));
    joints[at] = fromX + (alongX * along - alongY * aside) / apart;
    joints[at + 1] = fromY + (alongY * along + alongX * aside) / apart;
}
