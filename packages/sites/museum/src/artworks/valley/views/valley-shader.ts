import { NOISE_SHADER, type ShaderNumbers, type ShaderNumbersOptions } from '../../shared';
import { HIGHEST_LAND, LAND_LENGTH, LAND_WIDTH, type ValleyFlightModel } from '../models';
import { type ValleyCamera, VIEW_REACH } from './create-valley-camera';

// What the two screens that a shader draws have in common: where each pixel
// looks, and what part of the land it finds there.

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

export const VALLEY_NUMBERS: ShaderNumbersOptions = {
    numbers: ['uShape', 'uWind', 'uHaze', 'uCloud'], triples: ['uEye', 'uForward', 'uRight', 'uUp', 'uSun'],
};

/**
 * The GLSL that finds the land. `march` follows a line from the eye, and
 * returns how far off it meets the ground, or more than `most` if it never
 * does. It takes long steps high above the ground, and short ones close to it.
 */
export const VALLEY_SHADER = `
const float HIGHEST = ${HIGHEST_LAND}.0;

${NOISE_SHADER}
float landAt(vec2 at) {
    vec2 parts = textureLod(uLand, (at + 0.5) / vec2(${LAND_WIDTH}.0, ${LAND_LENGTH}.0), 0.0).xy;
    return parts.x + parts.y;
}

// The height of the land round about, blurred. A place that's lower than that gets less light from the sky
float landRound(vec2 at) {
    vec2 parts = textureLod(uLand, (at + 0.5) / vec2(${LAND_WIDTH}.0, ${LAND_LENGTH}.0), 4.0).xy;
    return parts.x + parts.y;
}

vec3 landNormal(vec2 at, float reach) {
    float x = landAt(at - vec2(reach, 0.0)) - landAt(at + vec2(reach, 0.0));
    float z = landAt(at - vec2(0.0, reach)) - landAt(at + vec2(0.0, reach));
    return normalize(vec3(x, 2.0 * reach, z));
}

float march(vec3 from, vec3 way, float start, float most, int steps) {
    float t = start;
    float last = start;
    float lastGap = 1.0;
    for (int i = 0; i < steps; i++) {
        vec3 at = from + way * t;
        float gap = at.y - landAt(at.xz);
        if (gap < 0.0) {
            // It has just gone under. The ground is between this step and the last
            return mix(last, t, lastGap / (lastGap - gap));
        }
        if (t > most || (way.y > 0.0 && at.y > HIGHEST)) return most + 1.0;
        last = t;
        lastGap = gap;
        t += max(gap * 0.62, 0.05 + 0.006 * t);
    }
    return way.y > 0.0 ? most + 1.0 : t;
}

// How much of the sun reaches a place past the hills, with a soft edge that's wider the farther the hill is
float findShade(vec3 from, float softness, int steps) {
    float light = 1.0;
    float t = 0.5;
    for (int i = 0; i < steps; i++) {
        vec3 at = from + uSun * t;
        if (at.y > HIGHEST) break;
        float gap = at.y - landAt(at.xz);
        light = min(light, softness * gap / t);
        if (light < 0.0) return 0.0;
        t += clamp(gap * 0.8, 0.6 + 0.04 * t, 14.0);
    }
    return light * light * (3.0 - 2.0 * light);
}

vec3 findWay(vec2 at) {
    vec2 place = vec2((at.x - 0.5) * uShape, 0.5 - at.y) * ${(2 * VIEW_REACH).toFixed(3)};
    return normalize(uForward + uRight * place.x + uUp * place.y);
}
`;

// ---------------------------------------------------------------------------
// Function
// ---------------------------------------------------------------------------

/** Sets the numbers that `VALLEY_SHADER` reads, from the flight as it is now. */
export function setValleyNumbers({ setNumber, setTriple }: ShaderNumbers, flight: ValleyFlightModel, camera: ValleyCamera, eye: [number, number, number]): void {
    camera.aim();
    eye[0] = flight.x;
    eye[1] = flight.y;
    eye[2] = flight.z;
    setTriple('uEye', eye);
    setTriple('uForward', camera.forward);
    setTriple('uRight', camera.right);
    setTriple('uUp', camera.up);
    setTriple('uSun', flight.sun);
    setNumber('uWind', flight.windSeconds);
    setNumber('uHaze', flight.haze);
    setNumber('uCloud', flight.cloud);
}
