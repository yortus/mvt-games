import { Container } from 'pixi.js';
import { listenToPointer } from '@mvtjs/game-kit/input/pixi';
import { setRefresh } from '@mvtjs/pixi';
import { createShaderPicture } from '../../shared';
import type { SandModel } from '../models';

// ---------------------------------------------------------------------------
// Bindings
// ---------------------------------------------------------------------------

export interface SandViewBindings {
    /** A fixed value. The view reads nearly all of it, and a touch pours in some sand. */
    readonly model: SandModel;
    readonly width: number;
    readonly height: number;
}

// ---------------------------------------------------------------------------
// View
// ---------------------------------------------------------------------------

/** Draws the sand grain by grain, in a wooden frame that turns with it. */
export function SandView({ model, width, height }: SandViewBindings): Container {
    const { columns, rows, squares } = model;
    const cells = new Uint8Array(columns * rows * 4);
    const picture = createShaderPicture({
        name: 'sand', width, height, numbers: ['uAngle'], grid: { columns, rows, cells }, fragment: createFragment(columns, rows, height / width),
    });
    const view = new Container({ children: [picture.view] });
    view.cursor = 'pointer';
    listenToPointer({ target: view, onPressed: pour, onMoved: pour });
    let drawnVersion = -1;
    setRefresh(view, () => {
        if (model.version !== drawnVersion) {
            drawnVersion = model.version;
            for (let i = 0; i < squares.length; i++) cells[i * 4] = squares[i];
            picture.resendGrid();
        }
        // It starts and stops gently
        const { turned } = model;
        picture.setNumber('uAngle', Math.PI * turned * turned * (3 - 2 * turned));
        picture.apply();
    });
    return view;

    function pour(x: number, y: number): void {
        model.pour(findPlace(x / width, INSET_X) * columns, findPlace(y / height, INSET_Y) * rows);
    }
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** How much of the picture lies outside the glass, on each side, and above and below. */
const INSET_X = 0.11;
const INSET_Y = 0.1;

function findPlace(share: number, inset: number): number {
    return (share - inset) / (1 - 2 * inset);
}

function createFragment(columns: number, rows: number, tallness: number): string {
    return `
const vec2 SIZE = vec2(${columns}.0, ${rows}.0);
const vec2 INSET = vec2(${INSET_X}, ${INSET_Y});
const float TALLNESS = ${tallness.toFixed(5)};

float speck(vec2 cell) {
    return fract(sin(dot(cell, vec2(127.1, 311.7))) * 43758.5453);
}

vec3 grain(float number) {
    if (number < 1.5) return vec3(0.90, 0.38, 0.24);
    if (number < 2.5) return vec3(0.96, 0.65, 0.28);
    if (number < 3.5) return vec3(0.97, 0.86, 0.62);
    if (number < 4.5) return vec3(0.36, 0.66, 0.62);
    if (number < 5.5) return vec3(0.17, 0.39, 0.52);
    return vec3(0.28, 0.17, 0.34);
}

vec3 timber(vec2 along) {
    float line = sin(along.y * 150.0 + 5.0 * sin(along.x * 7.0) + 2.0 * sin(along.x * 23.0));
    return vec3(0.40, 0.25, 0.15) * (1.0 + 0.10 * line + 0.05 * speck(floor(along * 500.0)));
}

vec3 paint(vec2 at) {
    vec3 wall = mix(vec3(0.89, 0.87, 0.82), vec3(0.83, 0.81, 0.76), at.y);
    // Where this place is in the frame, before it was turned
    vec2 from = (at - 0.5) * vec2(1.0, TALLNESS);
    vec2 half_ = 0.5 * (1.0 - 2.0 * INSET) * vec2(1.0, TALLNESS);
    float c = cos(uAngle);
    float s = sin(uAngle);
    vec2 inside = vec2(from.x * c + from.y * s, from.y * c - from.x * s);
    // It shrinks a little as it turns, to keep its corners in the picture
    inside *= 1.0 + 0.42 * s;
    float pixel = fwidth(at.x) * (1.0 + 0.42 * s);
    vec2 past = abs(inside) - half_;
    float glass = max(past.x, past.y);
    float shadow = length(max(abs(inside - vec2(-0.012, 0.02)) - half_ - 0.03, 0.0));
    wall *= 0.72 + 0.28 * smoothstep(0.0, 0.05, shadow);

    float frame = length(max(past - 0.034, 0.0)) - 0.012;
    vec2 grainAlong = past.x > past.y ? inside.yx : inside;
    vec3 wood = timber(grainAlong) * (1.05 - 6.0 * abs(glass - 0.022));
    vec3 colour = mix(wall, wood, clamp(0.5 - frame / pixel, 0.0, 1.0));

    if (glass < 0.0) {
        vec2 place = (inside / half_ * 0.5 + 0.5) * SIZE;
        vec2 cell = floor(place);
        float number = floor(texelFetch(uGrid, ivec2(clamp(cell, vec2(0.0), SIZE - 1.0)), 0).r * 255.0 + 0.5);
        vec3 back = mix(vec3(0.975, 0.965, 0.94), vec3(0.92, 0.91, 0.88), at.y);
        if (number > 200.0) colour = timber(inside * 0.8 + 0.3) * 1.15;
        else if (number > 0.5) colour = grain(number) * (0.86 + 0.24 * speck(cell));
        else colour = back;
        // The frame's shadow on what is behind the glass
        colour *= 0.80 + 0.20 * smoothstep(0.0, 0.022, -glass);
    }
    return colour;
}
`;
}
