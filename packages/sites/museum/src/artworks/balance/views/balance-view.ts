import type { Container } from 'pixi.js';
import { listenToPointer } from '@mvtjs/game-kit/input/pixi';
import { setRefresh } from '@mvtjs/pixi';
import { createShaderPicture } from '../../shared';
import { type BalanceModel, BLOCK_COUNT } from '../models';

// ---------------------------------------------------------------------------
// Bindings
// ---------------------------------------------------------------------------

export interface BalanceViewBindings {
    /** A fixed value. The view reads nearly all of it, and a touch changes a block. */
    readonly model: BalanceModel;
    readonly width: number;
    readonly height: number;
}

// ---------------------------------------------------------------------------
// View
// ---------------------------------------------------------------------------

/** Draws the blocks, as painted paper, and the beam beneath them. */
export function BalanceView({ model, width, height }: BalanceViewBindings): Container {
    const { view, setNumber, setTripleList, apply } = createShaderPicture({
        name: 'balance', width, height, fragment: FRAGMENT, numbers: ['uHigh', 'uTilt', 'uWidth'],
        tripleLists: { uPlaces: BLOCK_COUNT, uSizes: BLOCK_COUNT, uPaints: BLOCK_COUNT * 2 },
    });
    view.cursor = 'pointer';
    listenToPointer({ target: view, onPressed: (x, y) => model.changeBlockAt((x / width - MARGIN) / INNER_WIDTH, (y / width - MARGIN) / INNER_WIDTH) });
    setNumber('uHigh', height / width);
    setNumber('uWidth', width);
    const places = new Float32Array(BLOCK_COUNT * 3);
    const sizes = new Float32Array(BLOCK_COUNT * 3);
    setRefresh(view, () => {
        for (let i = 0; i < BLOCK_COUNT; i++) {
            places[i * 3] = MARGIN + model.places[i * 4] * INNER_WIDTH;
            places[i * 3 + 1] = MARGIN + model.places[i * 4 + 1] * INNER_WIDTH;
            places[i * 3 + 2] = model.discs[i] * INNER_WIDTH;
            sizes[i * 3] = model.places[i * 4 + 2] * INNER_WIDTH;
            sizes[i * 3 + 1] = model.places[i * 4 + 3] * INNER_WIDTH;
        }
        setTripleList('uPlaces', places);
        setTripleList('uSizes', sizes);
        setTripleList('uPaints', model.colours);
        setNumber('uTilt', model.tilt);
        apply();
    });
    return view;
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** The ground that shows round the blocks, and the room beneath them for the beam, as shares of the picture's width. */
const MARGIN = 0.035;
const INNER_WIDTH = 1 - 2 * MARGIN;
const BEAM_ROOM = 0.115;

/** Finds how high the blocks' own picture is, where it's 1 wide, in a view of a size. */
export function findPictureHeight(width: number, height: number): number {
    return (height / width - 2 * MARGIN - BEAM_ROOM) / INNER_WIDTH;
}

const FRAGMENT = `
float pick(vec2 cell) {
    return fract(sin(dot(cell, vec2(127.1, 311.7))) * 43758.5453);
}

float noise(vec2 at) {
    vec2 cell = floor(at);
    vec2 part = at - cell;
    part = part * part * (3.0 - 2.0 * part);
    return mix(mix(pick(cell), pick(cell + vec2(1.0, 0.0)), part.x), mix(pick(cell + vec2(0.0, 1.0)), pick(cell + vec2(1.0, 1.0)), part.x), part.y);
}

/** Paint laid on with a broad, flat brush. */
vec3 lay(vec3 paint, vec2 place, float turn) {
    vec2 brush = turn > 0.5 ? place.yx : place;
    float streak = noise(vec2(brush.x * 5.0, brush.y * 120.0) + turn * 40.0) * 0.6 + noise(vec2(brush.x * 14.0, brush.y * 260.0)) * 0.4;
    return paint * (0.94 + 0.10 * streak);
}

vec3 paint(vec2 at) {
    vec2 place = vec2(at.x, at.y * uHigh);
    float pixel = 1.0 / uWidth;
    vec3 ground = vec3(0.90, 0.86, 0.78) * (0.97 + 0.05 * noise(place * 220.0));
    vec3 colour = ground;
    float shake = 0.0022 * (noise(place * 38.0) - 0.5);
    for (int i = 0; i < ${BLOCK_COUNT}; i++) {
        vec2 middle = 0.5 * uSizes[i].xy;
        vec2 away = place - uPlaces[i].xy - middle;
        vec2 beyond = abs(away) - middle + 0.0085;
        float edge = length(max(beyond, 0.0)) + min(max(beyond.x, beyond.y), 0.0) - 0.004 + shake;
        if (edge > 0.02) continue;
        float turn = mod(float(i), 2.0);
        // A thin shadow, since each block is a piece of paper stuck on
        colour *= 1.0 - 0.16 * (1.0 - smoothstep(0.0, 0.006, edge - 0.55 * dot(normalize(away + 1e-5), vec2(0.55, 0.83)) * 0.006));
        colour = mix(colour, lay(uPaints[i * 2], place, turn), 1.0 - smoothstep(-pixel, pixel, edge));
        float disc = length(away) - uPlaces[i].z + shake;
        if (uPlaces[i].z > 0.0) colour = mix(colour, lay(uPaints[i * 2 + 1], place, 1.0 - turn), 1.0 - smoothstep(-pixel, pixel, disc));
    }
    // The beam, on its point
    vec3 ink = vec3(0.165, 0.169, 0.271);
    vec2 pivot = vec2(0.5, uHigh - 0.074);
    vec2 from = place - pivot;
    float angle = 0.22 * uTilt;
    vec2 along = vec2(cos(angle), sin(angle));
    vec2 turned = vec2(dot(from, along), dot(from, vec2(-along.y, along.x)));
    float beam = max(abs(turned.x) - 0.36, abs(turned.y) - 0.0038);
    // A weight at each end, which stay the same: what pulls them is the picture
    float ends = min(length(turned - vec2(-0.345, -0.017)), length(turned - vec2(0.345, -0.017))) - 0.0145;
    float point = max(abs(from.x) * 0.86 - (from.y - 0.005) * 0.5, from.y - 0.034);
    float mark = min(min(beam, ends), point);
    return mix(colour, ink, 1.0 - smoothstep(-pixel, pixel, mark));
}
`;
