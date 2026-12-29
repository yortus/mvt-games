import { Container } from 'pixi.js';
import { listenToPointer } from '@mvtjs/game-kit/input/pixi';
import { setRefresh } from '@mvtjs/pixi';
import { createShaderPicture } from '../../shared';
import type { CoatsModel } from '../models';

// ---------------------------------------------------------------------------
// Bindings
// ---------------------------------------------------------------------------

export interface CoatsViewBindings {
    /** A fixed value. The view reads nearly all of it, and a touch starts a spot. */
    readonly model: CoatsModel;
    readonly width: number;
    readonly height: number;
}

// ---------------------------------------------------------------------------
// View
// ---------------------------------------------------------------------------

/** Draws the coat with a shader, which reads the model's cells and combs each edge into fur, or into scales for the fish. */
export function CoatsView({ model, width, height }: CoatsViewBindings): Container {
    const { columns, rows } = model;
    const cells = new Uint8Array(columns * rows * 4);
    const picture = createShaderPicture({ name: 'coats', width, height, numbers: ['uCoat'], grid: { columns, rows, cells }, fragment: FRAGMENT });
    const view = new Container({ children: [picture.view] });
    view.cursor = 'pointer';
    listenToPointer({ target: view, onPressed: startSpot, onMoved: startSpot });
    let drawnVersion = -1;
    setRefresh(view, () => {
        const { version, colours, coatIndex } = model;
        if (version === drawnVersion) return;
        drawnVersion = version;
        for (let i = 0; i < colours.length; i++) cells[i * 4] = Math.max(0, Math.min(255, 127.5 + 127.5 * colours[i]));
        picture.resendGrid();
        picture.setNumber('uCoat', coatIndex);
        picture.apply();
    });
    return view;

    function startSpot(x: number, y: number): void {
        model.startSpot((x / width) * columns - 0.5, (y / height) * rows - 0.5);
    }
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

const FRAGMENT = `
float speck(vec2 cell) {
    return fract(sin(dot(cell, vec2(127.1, 311.7))) * 43758.5453);
}

float cloud(vec2 at) {
    vec2 cell = floor(at);
    vec2 part = fract(at);
    part = part * part * (3.0 - 2.0 * part);
    return mix(mix(speck(cell), speck(cell + vec2(1.0, 0.0)), part.x), mix(speck(cell + vec2(0.0, 1.0)), speck(cell + 1.0), part.x), part.y);
}

// How far a place is from the nearest line along the top of the colour's hills. How the ground slopes, and how it bends, say where that is
float findRidge(vec2 at) {
    const float STEP = 0.021;
    vec2 x = vec2(STEP, 0.0);
    vec2 y = vec2(0.0, STEP);
    float here = readGrid(at).r;
    float left = readGrid(at - x).r;
    float right = readGrid(at + x).r;
    float up = readGrid(at - y).r;
    float down = readGrid(at + y).r;
    float corners = readGrid(at + x + y).r + readGrid(at - x - y).r - readGrid(at + x - y).r - readGrid(at - x + y).r;
    vec2 slope = vec2(right - left, down - up) / (2.0 * STEP);
    vec3 bend = vec3(right + left - 2.0 * here, down + up - 2.0 * here, 0.25 * corners) / (STEP * STEP);
    // The way across the ridge is the one along which the ground bends down the most
    float middle = 0.5 * (bend.x + bend.y);
    float spread = length(vec2(0.5 * (bend.x - bend.y), bend.z));
    float most = middle - spread;
    if (most > -60.0) return 1.0;
    float angle = 0.5 * atan(2.0 * bend.z, bend.x - bend.y) + 1.570796;
    return abs(dot(slope, vec2(cos(angle), sin(angle))) / most);
}

vec3 paintFish(vec2 at) {
    // Rows of scales, each row half a scale along from the last
    vec2 place = at * vec2(26.0, 46.0);
    float number = floor(place.y);
    vec2 scale = vec2(fract(place.x + 0.5 * mod(number, 2.0)) - 0.5, fract(place.y));
    // The scale above covers the top of this one
    vec2 beside = vec2(scale.x - (scale.x > 0.0 ? 0.5 : -0.5), scale.y);
    float rim = length(vec2(beside.x, 0.5 * (beside.y + 1.0))) / 0.56;
    if (rim > 1.0) rim = length(vec2(scale.x, 0.5 * scale.y)) / 0.56;
    // This one covers the top of the next row's
    if (rim > 1.0) rim = length(vec2(beside.x, 0.5 * (1.0 - beside.y))) / 0.56;
    float on = smoothstep(0.42, 0.58, readGrid(at).r);
    vec3 blue = mix(vec3(0.04, 0.16, 0.42), vec3(0.10, 0.45, 0.68), cloud(at * 3.0));
    vec3 gold = mix(vec3(0.98, 0.72, 0.16), vec3(0.98, 0.50, 0.14), at.y);
    vec3 colour = mix(blue, gold, on);
    colour *= 1.06 - 0.34 * smoothstep(0.62, 1.0, rim) - 0.10 * smoothstep(0.7, 0.0, rim);
    float shine = smoothstep(0.35, 0.0, abs(at.y - 0.34 - 0.05 * sin(at.x * 4.0)));
    return colour * (0.82 + 0.30 * shine);
}

vec3 paint(vec2 at) {
    if (uCoat > 2.5) return paintFish(at);
    // Fur: thin strands that all lie nearly one way, which carry the colour a little along with them
    float lie = 0.35 * (cloud(at * 3.0) - 0.5);
    vec2 combed = vec2(at.x + lie * at.y, at.y);
    float strand = cloud(combed * vec2(230.0, 22.0));
    float fine = cloud(combed * vec2(420.0, 40.0) + 9.0);
    vec2 root = at + vec2(0.004 * (fine - 0.5), 0.022 * (strand - 0.5));
    float value = readGrid(root).r;
    vec3 colour;
    if (uCoat < 0.5) {
        // The leopard: rosettes, whose middles are a warmer gold than the coat
        vec3 coat = mix(vec3(0.93, 0.72, 0.42), vec3(0.98, 0.85, 0.62), smoothstep(0.35, 1.0, cloud(at * 2.5)));
        float ring = smoothstep(0.34, 0.50, value);
        float middle = smoothstep(0.80, 0.93, value);
        colour = mix(coat, vec3(0.13, 0.08, 0.06), ring);
        colour = mix(colour, vec3(0.72, 0.43, 0.18), middle);
    } else if (uCoat < 1.5) {
        colour = mix(vec3(0.94, 0.91, 0.86), vec3(0.10, 0.09, 0.10), smoothstep(0.44, 0.56, value));
    } else {
        // The giraffe: here the net is the pale part, and only the ridge along the middle of it shows
        float net = value > 0.36 ? findRidge(root) : 1.0;
        vec3 patchOf = mix(vec3(0.62, 0.34, 0.15), vec3(0.40, 0.19, 0.09), smoothstep(0.75, 0.15, value));
        colour = mix(vec3(0.95, 0.85, 0.66), patchOf, smoothstep(0.0065, 0.0095, net));
    }
    colour *= 0.80 + 0.26 * strand + 0.14 * fine;
    return colour * (1.04 - 0.22 * length(at - vec2(0.45, 0.4)));
}
`;
