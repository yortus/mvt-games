// The polynomials in this file are FreeBSD's msun, from fdlibm:
// Copyright (C) 1993 by Sun Microsystems, Inc. All rights reserved.
// Permission to use, copy, modify, and distribute this software is freely
// granted, provided that this notice is preserved.

// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

/**
 * Stand-ins for the functions of `Math` that browsers round differently. The
 * JavaScript standard leaves the last digits of `Math.sin` and its like to
 * each browser, and Chrome's and Firefox's differ. One last digit is enough
 * to send a game another way within seconds, so a game recorded in one
 * browser wouldn't replay in another.
 *
 * These use only `+`, `-`, `*`, `/` and `Math.sqrt`, which the standard says
 * how to round, so they give the same bits everywhere. They're within a few
 * units of the last digit of the true value, as the browsers' own are.
 *
 * A game that records and replays uses them in its models, and in any data
 * that its models read. Views can go on using `Math`. Lint
 * (`@mvtjs/no-inexact-math`) keeps `Math`'s own versions out of a standalone
 * game's models and data.
 */
export interface ExactMath {
    /** The sine of `angle`, in radians. It loses accuracy for an angle beyond about a million. */
    readonly sin: (angle: number) => number;
    /** The cosine of `angle`, in radians. It loses accuracy for an angle beyond about a million. */
    readonly cos: (angle: number) => number;
    /** The angle from the x axis to the point (`x`, `y`), in radians, from -PI to PI. */
    readonly atan2: (y: number, x: number) => number;
    /** The length of the vector (`x`, `y`, `z`). Without `z`, it's the vector (`x`, `y`). */
    readonly hypot: (x: number, y: number, z?: number) => number;
    /** e to the power of `power`. */
    readonly exp: (power: number) => number;
    /** The natural logarithm of `x`. For `x` to the power of `p`, write `exp(p * log(x))`. */
    readonly log: (x: number) => number;
}

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

/** Maths that gives the same bits in every browser. */
export const exactMath: ExactMath = {
    sin: (angle) => computeSine(angle, 0),
    // A cosine is a sine a quarter turn on
    cos: (angle) => computeSine(angle, 1),
    atan2(y, x) {
        if (Number.isNaN(x) || Number.isNaN(y)) return NaN;
        // The sign of a zero says which side of the axis it's on, as `Math.atan2` has it
        const isLeft = x < 0 || Object.is(x, -0);
        const isBelow = y < 0 || Object.is(y, -0);
        let angle: number;
        if (y === 0) angle = 0;
        else if (x === 0) angle = HALF_PI;
        else if (Math.abs(x) === Infinity && Math.abs(y) === Infinity) angle = QUARTER_PI;
        else angle = computeArcTangent(Math.abs(y / x));
        if (isLeft) angle = Math.PI - angle;
        return isBelow ? -angle : angle;
    },
    hypot: (x, y, z = 0) => Math.sqrt(x * x + y * y + z * z),
    exp(power) {
        if (Number.isNaN(power)) return NaN;
        if (power > MAX_EXP) return Infinity;
        if (power < MIN_EXP) return 0;
        // e^power = 2^doublings * e^rest, with `rest` near 0, where a short series is enough
        const doublings = Math.round(power / Math.LN2);
        const rest = (power - doublings * LN2_HIGH) - doublings * LN2_LOW;
        let result = 1;
        for (let i = EXP_TERMS; i > 0; i--) result = 1 + result * rest / i;
        for (let i = 0; i < doublings; i++) result *= 2;
        for (let i = 0; i > doublings; i--) result /= 2;
        return result;
    },
    log(x) {
        if (Number.isNaN(x) || x < 0) return NaN;
        if (x === 0) return -Infinity;
        if (x === Infinity) return Infinity;
        // x = 2^doublings * (1 + rest), with 1 + rest near 1, where the polynomial holds
        let doublings = 0;
        let near = x;
        while (near > Math.SQRT2) {
            near /= 2;
            doublings++;
        }
        while (near < Math.SQRT1_2) {
            near *= 2;
            doublings--;
        }
        const rest = near - 1;
        const s = rest / (2 + rest);
        const square = s * s;
        let sum = 0;
        for (let i = LOG_TERMS.length - 1; i >= 0; i--) sum = (sum + LOG_TERMS[i]) * square;
        const half = 0.5 * rest * rest;
        return doublings * LN2_HIGH - ((half - (s * (half + sum) + doublings * LN2_LOW)) - rest);
    },
};

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

const HALF_PI = Math.PI / 2;
const QUARTER_PI = Math.PI / 4;
/** PI / 2 in two parts. The first has few enough digits that a whole number of them is exact. */
const HALF_PI_HIGH = 1.57079632673412561417;
const HALF_PI_LOW = 6.07710050650619224932e-11;
/** The natural logarithm of 2, in two parts in the same way. */
const LN2_HIGH = 6.93147180369123816490e-01;
const LN2_LOW = 1.90821492927058770002e-10;
/** The powers of e beyond which a number can't hold the result. */
const MAX_EXP = 709.782712893384;
const MIN_EXP = -745.1332191019412;
const EXP_TERMS = 18;
const LOG_TERMS = [
    6.666666666666735130e-01, 3.999999999940941908e-01, 2.857142874366239149e-01, 2.222219843214978396e-01,
    1.818357216161805012e-01, 1.531383769920937332e-01, 1.479819860511658591e-01,
];

/** The sine of `angle`, with `quarterTurns` more added to it. */
function computeSine(angle: number, quarterTurns: number): number {
    // -0 stays -0, as `Math.sin` has it
    if (angle === 0 && quarterTurns === 0) return angle;
    // Brought within an eighth of a turn of 0, where the polynomials hold
    const turns = Math.round(angle / HALF_PI);
    const rest = (angle - turns * HALF_PI_HIGH) - turns * HALF_PI_LOW;
    const square = rest * rest;
    // `& 3` counts turns from 0 to 3, for a negative number of them too
    switch ((turns + quarterTurns) & 3) {
        case 0: return computeSineNearZero(rest, square);
        case 1: return computeCosineNearZero(square);
        case 2: return -computeSineNearZero(rest, square);
        default: return -computeCosineNearZero(square);
    }
}

function computeSineNearZero(x: number, square: number): number {
    return x + x * square * (-1.66666666666666324348e-01 + square * (8.33333333332248946124e-03 + square * (-1.98412698298579493134e-04
        + square * (2.75573137070700676789e-06 + square * (-2.50507602534068634195e-08 + square * 1.58969099521155010221e-10)))));
}

function computeCosineNearZero(square: number): number {
    return 1 - square * 0.5 + square * square * (4.16666666666666019037e-02 + square * (-1.38888888888741095749e-03 + square * (2.48015872894767294178e-05
        + square * (-2.75573143513906633035e-07 + square * (2.08757232129817482790e-09 + square * -1.13596475577881948265e-11)))));
}

/** The angle whose tangent is `tangent`, which isn't negative. */
function computeArcTangent(tangent: number): number {
    if (tangent === Infinity) return HALF_PI;
    // Measured from the nearest of a few known angles, so that what's left is small
    let base = 0;
    let x = tangent;
    if (x > 2.4375) {
        base = HALF_PI;
        x = -1 / x;
    }
    else if (x > 1.1875) {
        base = ARC_TANGENT_OF_1_5;
        x = (x - 1.5) / (1 + 1.5 * x);
    }
    else if (x > 0.6875) {
        base = QUARTER_PI;
        x = (x - 1) / (x + 1);
    }
    else if (x > 0.4375) {
        base = ARC_TANGENT_OF_0_5;
        x = (2 * x - 1) / (2 + x);
    }
    const square = x * x;
    let sum = 0;
    for (let i = ARC_TANGENT_TERMS.length - 1; i >= 0; i--) sum = sum * square + ARC_TANGENT_TERMS[i];
    return base + (x - x * square * sum);
}

const ARC_TANGENT_OF_0_5 = 4.63647609000806093515e-01;
const ARC_TANGENT_OF_1_5 = 9.82793723247329054082e-01;
const ARC_TANGENT_TERMS = [
    3.33333333333329318027e-01, -1.99999999998764832476e-01, 1.42857142725034663711e-01, -1.11111104054623557880e-01,
    9.09088713343650656196e-02, -7.69187620504482999495e-02, 6.66107313738753120669e-02, -5.83357013379057348645e-02,
    4.97687799461593236017e-02, -3.65315727442169155270e-02, 1.62858201153657823623e-02,
];
