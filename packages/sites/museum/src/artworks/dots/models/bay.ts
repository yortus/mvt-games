// ---------------------------------------------------------------------------
// Function
// ---------------------------------------------------------------------------

/**
 * Looks at one place in a bay on a still evening: the sun going down behind
 * the sea, a headland, and two boats coming home. The view is 1.5 wide and 1
 * high, with y going down. It writes the red, the green and the blue there
 * into `colour`, each from 0 to 1.
 */
export function lookAtBay(x: number, y: number, colour: Float32Array): void {
    if (y < HORIZON) {
        lookAtSky(x, y, colour);
        const headland = HORIZON - 0.105 * smooth((0.50 - x) / 0.42) - 0.020 * smooth((0.62 - x) / 0.10) - 0.008 * Math.sin(x * 31) * smooth((0.5 - x) / 0.2);
        if (x < 0.62 && y > headland) set(colour, 0.30 + 0.16 * smooth((x - 0.1) / 0.5), 0.27, 0.47);
    }
    else {
        const near = (y - HORIZON) / (1 - HORIZON);
        // The sea shows the sky upside down, pulled out by the swell
        const swell = Math.sin(y * 150 / (0.35 + near) + 3 * Math.sin(x * 9 + y * 20)) * (0.02 + 0.05 * near);
        lookAtSky(x + swell, HORIZON - (HORIZON * 0.92) * Math.min(1, near * 0.85 + 0.6 * Math.abs(swell)), colour);
        mix(colour, 0.13, 0.36, 0.68, 0.45 + 0.33 * near);
        const path = Math.exp(-(((x - SUN_X) / (0.045 + 0.13 * near)) ** 2)) * smooth(0.62 + 0.75 * Math.sin(y * 135 / (0.45 + near) + 2.5 * Math.sin(x * 21)));
        mix(colour, 1, 0.62, 0.17, path * (1 - 0.15 * near));
        if (x < 0.62) mix(colour, 0.24, 0.24, 0.44, 0.6 * smooth(1 - near / 0.16) * smooth((0.6 - x) / 0.3));
    }
    addBoat(x, y, 0.62, 0.66, 0.235, colour);
    addBoat(x, y, 1.27, 0.535, 0.105, colour);
    addShore(x, y, colour);
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

const HORIZON = 0.43;
const SUN_X = 0.98;
const SUN_Y = 0.335;

function lookAtSky(x: number, y: number, colour: Float32Array): void {
    const low = y / HORIZON;
    set(colour, 0.36 + 0.64 * low ** 0.9, 0.40 + 0.20 * low * low, 0.80 - 0.38 * low);
    const toSun = Math.hypot(x - SUN_X, (y - SUN_Y) * 1.25);
    mix(colour, 1, 0.76, 0.24, 0.95 * Math.exp(-toSun * 4.2));
    // Long clouds, lit from below
    const band = Math.sin(y * 46 + 2.2 * Math.sin(x * 3.1) + x * 4) * smooth((0.34 - y) / 0.12) * smooth((y - 0.03) / 0.08);
    if (band > 0.35) mix(colour, 0.98, 0.46, 0.42, 0.75 * smooth((band - 0.35) / 0.4));
    if (toSun < 0.052) set(colour, 1, 0.95, 0.70);
}

/** A boat with two sails, standing on the water at a place, with its reflection. */
function addBoat(x: number, y: number, boatX: number, boatY: number, size: number, colour: Float32Array): void {
    const isReflection = y > boatY;
    const across = (x - boatX) / size + (isReflection ? 0.05 * Math.sin(y * 260) : 0);
    const up = (isReflection ? (y - boatY) * 1.35 : boatY - y) / size;
    if (Math.abs(across) > 0.6 || up > 1.25) return;
    const strength = isReflection ? 0.62 * (1 - 0.6 * up) : 1;
    const hull = 0.50 - 0.9 * Math.max(0, 0.13 - up);
    if (up < 0.13 && across > -hull && across < hull + 0.06 * up) mix(colour, 0.36, 0.12, 0.20, strength);
    else if (up > 0.17 && up < 1.2 && across > 0.02 && across < 0.46 * (1 - (up - 0.17) / 1.03) ** 0.8) mix(colour, 0.93, 0.40, 0.18, strength);
    else if (up > 0.17 && up < 0.98 && across < -0.02 && across > -0.40 * (1 - (up - 0.17) / 0.81)) mix(colour, 1, 0.90, 0.68, strength);
    else if (Math.abs(across) < 0.02 && up < 1.23) mix(colour, 0.25, 0.14, 0.25, strength);
}

/** The dune at the front, with grass along its top. */
function addShore(x: number, y: number, colour: Float32Array): void {
    const top = 0.985 - 0.17 * smooth((x - 0.75) / 0.75) - 0.012 * Math.sin(x * 9);
    const blade = 0.06 * smooth((x - 0.9) / 0.3) * Math.abs(Math.sin(x * 74 + 5 * Math.sin(x * 23)));
    if (y > top + 0.035) set(colour, 0.93 - 0.35 * smooth((y - top) / 0.2), 0.68 - 0.30 * smooth((y - top) / 0.2), 0.46);
    else if (y > top - blade) set(colour, 0.25, 0.34, 0.28);
}

function set(colour: Float32Array, red: number, green: number, blue: number): void {
    colour[0] = red;
    colour[1] = green;
    colour[2] = blue;
}

function mix(colour: Float32Array, red: number, green: number, blue: number, share: number): void {
    colour[0] += (red - colour[0]) * share;
    colour[1] += (green - colour[1]) * share;
    colour[2] += (blue - colour[2]) * share;
}

function smooth(share: number): number {
    const part = Math.max(0, Math.min(1, share));
    return part * part * (3 - 2 * part);
}
