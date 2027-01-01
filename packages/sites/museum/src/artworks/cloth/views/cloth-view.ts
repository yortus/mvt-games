import { Container } from 'pixi.js';
import { listenToPointer } from '@mvtjs/game-kit/input/pixi';
import { setRefresh } from '@mvtjs/pixi';
import { createShaderPicture } from '../../shared';
import { type ClothModel, WAYS_TO_LOOK } from '../models';

// ---------------------------------------------------------------------------
// Bindings
// ---------------------------------------------------------------------------

export interface ClothViewBindings {
    /** A fixed value. The view reads nearly all of it, and a tap on the strip below the cloth changes the rule. */
    readonly model: ClothModel;
    readonly width: number;
    readonly height: number;
}

// ---------------------------------------------------------------------------
// View
// ---------------------------------------------------------------------------

/** Draws the cloth thread by thread, with its newest row at the bottom, and the rule on a strip below it. */
export function ClothView({ model, width, height }: ClothViewBindings): Container {
    const { columns, rows, threads, rowRules } = model;
    const cells = new Uint8Array(columns * rows * 4);
    const picture = createShaderPicture({
        name: 'cloth', width, height, numbers: ['uWoven', 'uRule'], grid: { columns, rows, cells }, fragment: createFragment(columns, rows, height / width),
    });
    const view = new Container({ children: [picture.view] });
    view.cursor = 'pointer';
    listenToPointer({
        target: view,
        onPressed(x, y) {
            // The ways run from 7 down to 0, as the digits of the rule's number do
            if (y > height * CLOTH_SHARE) model.changeAnswer(WAYS_TO_LOOK - 1 - Math.min(WAYS_TO_LOOK - 1, Math.floor((x / width) * WAYS_TO_LOOK)));
        },
    });
    let drawnRows = -1;
    setRefresh(view, () => {
        const rowCount = Math.floor(model.wovenRows);
        if (rowCount !== drawnRows) {
            drawnRows = rowCount;
            for (let row = 0; row < rows; row++) {
                for (let i = row * columns; i < (row + 1) * columns; i++) {
                    cells[i * 4] = threads[i] * 255;
                    cells[i * 4 + 1] = rowRules[row];
                }
            }
            picture.resendGrid();
        }
        // Where the cloth ends, part way down its newest row. It's small enough to keep its fraction
        // exact in the shader, after days of weaving
        picture.setNumber('uWoven', (rowCount % rows) + rows - 1 + (model.wovenRows - rowCount));
        picture.setNumber('uRule', model.rule);
        picture.apply();
    });
    return view;
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** How much of the picture is cloth. The rest is the strip that shows the rule. */
const CLOTH_SHARE = 0.86;

function createFragment(columns: number, rows: number, tallness: number): string {
    return `
const vec2 SIZE = vec2(${columns}.0, ${rows}.0);
const float CLOTH = ${CLOTH_SHARE};
const float TALLNESS = ${tallness.toFixed(5)};
const vec3 LINEN = vec3(0.93, 0.88, 0.78);

float speck(vec2 cell) {
    return fract(sin(dot(cell, vec2(127.1, 311.7))) * 43758.5453);
}

// Each rule has a dye of its own
vec3 dye(float rule) {
    float pick = 5.0 * fract(rule * 0.381966 + 0.45);
    if (pick < 1.0) return vec3(0.12, 0.20, 0.42);
    if (pick < 2.0) return vec3(0.62, 0.16, 0.17);
    if (pick < 3.0) return vec3(0.10, 0.38, 0.38);
    if (pick < 4.0) return vec3(0.74, 0.42, 0.10);
    return vec3(0.36, 0.17, 0.36);
}

vec3 paintCloth(vec2 at) {
    // Rows that are as tall as the threads are wide, from the newest one up
    vec2 place = vec2(at.x * SIZE.x, uWoven - (CLOTH - at.y) * TALLNESS * SIZE.x);
    vec2 cell = floor(place);
    vec2 part = fract(place) - 0.5;
    vec4 thread = texelFetch(uGrid, ivec2(int(cell.x), int(mod(cell.y, SIZE.y))), 0);
    bool isColoured = thread.r > 0.5;
    // A coloured thread lies across, over the upright ones, and a plain one lies upright, over the coloured
    vec2 lie = isColoured ? part : part.yx;
    float ply = 0.5 + 0.5 * sin(6.28318 * (lie.x * 2.0 + lie.y * 1.4));
    float round_ = sqrt(max(0.0, 1.0 - 3.4 * lie.y * lie.y));
    float over = 1.0 - 1.5 * pow(abs(lie.x), 2.6);
    vec3 colour = isColoured ? dye(floor(thread.g * 255.0 + 0.5)) : LINEN;
    colour *= 0.90 + 0.16 * speck(isColoured ? cell.yy : cell.xx);
    return colour * (0.42 + 0.62 * round_ * over) * (0.93 + 0.10 * ply);
}

// How far inside a square a place is, with the square's middle at the origin
float square(vec2 from, float pixel) {
    vec2 inside = abs(from) - 0.095;
    return clamp(0.5 - max(inside.x, inside.y) / pixel, 0.0, 1.0);
}

vec3 paintRule(vec2 at) {
    vec3 colour = vec3(0.21, 0.17, 0.15) * (0.96 + 0.06 * speck(floor(at * vec2(280.0, 160.0))));
    vec2 place = vec2(at.x * 8.0, (at.y - CLOTH) * TALLNESS * 8.0);
    float middle = 0.5 * (1.0 - CLOTH) * TALLNESS * 8.0;
    float way = 7.0 - floor(place.x);
    vec2 from = vec2(fract(place.x) - 0.5, place.y - middle);
    float pixel = fwidth(place.x);
    if (pixel > 0.5) pixel = 0.02;
    vec3 on = mix(dye(uRule), vec3(1.0), 0.28);
    for (int i = 0; i < 3; i++) {
        float digit = mod(floor(way / exp2(float(2 - i))), 2.0);
        colour = mix(colour, digit > 0.5 ? on : LINEN, square(from - vec2(0.235 * float(i - 1), -0.14), pixel));
    }
    float answer = mod(floor(uRule / exp2(way)), 2.0);
    return mix(colour, answer > 0.5 ? on : LINEN, square(from - vec2(0.0, 0.16), pixel));
}

vec3 paint(vec2 at) {
    vec3 cloth = paintCloth(at);
    vec3 rule = paintRule(at);
    return at.y < CLOTH ? cloth : rule;
}
`;
}
