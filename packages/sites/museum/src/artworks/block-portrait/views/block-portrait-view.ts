import type { Container } from 'pixi.js';
import { setRefresh } from '@mvtjs/pixi';
import { createShaderPicture } from '../../shared';
import type { BlockPortraitModel } from '../models';

// ---------------------------------------------------------------------------
// Bindings
// ---------------------------------------------------------------------------

export interface BlockPortraitViewBindings {
    /** A fixed value. The view reads all of it. */
    readonly model: BlockPortraitModel;
    readonly width: number;
    readonly height: number;
}

// ---------------------------------------------------------------------------
// View
// ---------------------------------------------------------------------------

/** Draws each tile with a pattern in strong colours, which average out to the colour of the cat there. As the picture moves away, it shrinks inside its frame. */
export function BlockPortraitView({ model, width, height }: BlockPortraitViewBindings): Container {
    const picture = createShaderPicture({
        name: 'block-portrait', width, height, numbers: ['uTilesAcross', 'uDistance', 'uClosed', 'uGaze'], fragment: createFragment(width / height),
    });
    setRefresh(picture.view, () => {
        picture.setNumber('uTilesAcross', model.tilesAcross);
        picture.setNumber('uDistance', model.distance);
        picture.setNumber('uClosed', model.closed);
        picture.setNumber('uGaze', model.gaze);
        picture.apply();
    });
    return picture.view;
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** Writes the shader, for a picture that's `shape` times as wide as it's tall. */
function createFragment(shape: number): string {
    return `
const float SHAPE = ${shape.toFixed(4)};
/** How much smaller the picture is when it's as far away as it goes. */
const float SMALLEST = 0.14;
/** How much of a tile is inside its middle, and inside its ring. */
const float MIDDLE_AREA = 0.17;
const float RING_AREA = 0.52;

float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}

/** A soft blob, 1 in the middle and 0 well outside. */
float blob(vec2 p, vec2 middle, vec2 size) {
    float away = length((p - middle) / size);
    return 1.0 - smoothstep(0.55, 1.35, away);
}

/** The cat's face, in soft shapes only, with x from the middle and y from the top. */
vec3 findCat(vec2 p) {
    float side = abs(p.x);
    vec2 q = vec2(side, p.y);
    vec3 colour = mix(vec3(0.97, 0.95, 0.84), vec3(0.78, 0.90, 0.95), smoothstep(0.0, 1.0, p.y));
    vec3 fur = vec3(0.40, 0.21, 0.10);
    // The chest, the ears, and the head over them
    colour = mix(colour, fur * 0.92, blob(p, vec2(0.0, 1.06), vec2(0.36, 0.40)));
    // Each ear leans out, and narrows to its tip
    vec2 ear = vec2(q.x - 0.205 - 0.22 * (0.30 - q.y), q.y - 0.255);
    float narrow = mix(0.45, 1.25, smoothstep(-0.15, 0.10, ear.y));
    colour = mix(colour, fur * 0.80, blob(vec2(ear.x / narrow, ear.y), vec2(0.0), vec2(0.088, 0.135)));
    colour = mix(colour, vec3(0.70, 0.50, 0.44), 0.7 * blob(vec2(ear.x / narrow, ear.y), vec2(0.0, 0.03), vec2(0.045, 0.080)));
    colour = mix(colour, fur, blob(p, vec2(0.0, 0.48), vec2(0.295, 0.245)));
    // Stripes on the forehead and the cheeks
    float stripes = blob(q, vec2(0.0, 0.315), vec2(0.022, 0.075)) + blob(q, vec2(0.065, 0.325), vec2(0.020, 0.062));
    vec2 cheek = q - vec2(0.255, 0.50);
    stripes += blob(vec2(cheek.x, cheek.y + 0.35 * cheek.x), vec2(0.0, 0.0), vec2(0.065, 0.017)) + blob(vec2(cheek.x, cheek.y + 0.2 * cheek.x), vec2(-0.005, 0.065), vec2(0.060, 0.017));
    colour = mix(colour, fur * 0.45, clamp(stripes, 0.0, 1.0));
    // A pale muzzle and chin, and a bib
    colour = mix(colour, vec3(0.90, 0.85, 0.77), 0.95 * blob(q, vec2(0.050, 0.595), vec2(0.088, 0.070)));
    colour = mix(colour, vec3(0.88, 0.83, 0.75), 0.9 * blob(p, vec2(0.0, 0.89), vec2(0.13, 0.17)));
    colour = mix(colour, vec3(0.24, 0.16, 0.13), blob(vec2(q.x, q.y - 0.10 * q.x), vec2(0.026, 0.603), vec2(0.036, 0.011)));
    colour = mix(colour, vec3(0.66, 0.33, 0.31), blob(p, vec2(0.0, 0.550), vec2(0.036, 0.022)));
    // The eyes: a dark rim, a green iris, and a pupil
    vec2 eye = q - vec2(0.122, 0.445);
    float open = 1.0 - uClosed;
    colour = mix(colour, vec3(0.13, 0.10, 0.09), blob(eye, vec2(0.0), vec2(0.072, 0.014 + 0.044 * open)));
    colour = mix(colour, vec3(0.98, 0.95, 0.42), open * blob(eye, vec2(0.0), vec2(0.058, 0.004 + 0.044 * open)));
    vec2 pupil = vec2(p.x - sign(p.x) * 0.122 - 0.014 * uGaze, eye.y);
    colour = mix(colour, vec3(0.04, 0.04, 0.05), open * blob(pupil, vec2(0.0), vec2(0.020, 0.044)));
    return colour;
}

/** Returns a place's colour on a tile that averages out to a colour. The place is from the middle of the tile, which is 1 wide. */
vec3 decorate(vec2 p, vec2 tile, vec3 colour, float pixel) {
    float look = hash(tile);
    // A round, square or diamond middle and ring, each with the same area
    vec2 q = abs(p);
    float away = look < 0.4 ? length(p) * 1.77245 : look < 0.7 ? max(q.x, q.y) * 2.0 : (q.x + q.y) * 1.41421;
    float isMiddle = clamp((sqrt(MIDDLE_AREA) - away) / (2.0 * pixel) + 0.5, 0.0, 1.0);
    float isRing = clamp((sqrt(RING_AREA) - away) / (2.0 * pixel) + 0.5, 0.0, 1.0) - isMiddle;
    // The outside is bright on some tiles and dark on others, which breaks up the cat's outline. The ring makes up for the rest of the tile
    float swing = hash(tile + 41.0) < 0.5 ? 0.19 : -0.19;
    float hue = hash(tile + 17.0);
    vec3 rest = swing + 0.10 * cos(6.28318 * (hue + vec3(0.0, 0.33, 0.67)));
    vec3 middle = 0.7 * swing + 0.30 * cos(6.28318 * (hue + vec3(0.4, 0.73, 1.07)));
    vec3 ring = -((1.0 - RING_AREA) * rest + MIDDLE_AREA * middle) / (RING_AREA - MIDDLE_AREA);
    return colour + isMiddle * middle + isRing * ring + (1.0 - isMiddle - isRing) * rest;
}

vec3 paint(vec2 at) {
    // Something twice as far away looks half as big
    float scale = 1.0 / mix(1.0, 1.0 / SMALLEST, uDistance);
    vec2 p = (at - 0.5) / scale;
    vec2 outside = abs(p) - 0.5;
    // The wall behind the picture as it moves away
    if (max(outside.x, outside.y) > 0.0) return vec3(0.86, 0.845, 0.81) - 0.16 * exp(-90.0 * length(max(outside, 0.0)) * scale);
    float size = SHAPE / uTilesAcross;
    vec2 place = vec2(p.x * SHAPE, p.y) / size + vec2(0.5 * uTilesAcross, 0.5);
    vec2 tile = floor(place);
    // The cat's average colour across the tile
    vec3 colour = vec3(0.0);
    for (int i = 0; i < 9; i++) {
        vec2 spot = (tile + (vec2(float(i % 3), float(i / 3)) + 0.5) / 3.0 - vec2(0.5 * uTilesAcross, 0.5)) * size;
        colour += findCat(vec2(spot.x, spot.y + 0.5)) / 9.0;
    }
    // Kept away from black and white, so that the patterns have room on both sides
    colour = 0.22 + 0.55 * colour;
    float pixel = abs(dFdy(p.y)) / size;
    // Too small to draw, a pattern is its average colour, as it is to the eye
    return mix(decorate(place - tile - 0.5, tile, colour, pixel), colour, smoothstep(0.16, 0.40, pixel));
}
`;
}
