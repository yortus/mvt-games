import { Container } from 'pixi.js';
import { listenToPointer } from '@mvtjs/game-kit/input/pixi';
import { setRefresh, setUpdate } from '@mvtjs/pixi';
import { createShaderPicture } from '../../shared';
import type { AntModel } from '../models';

// ---------------------------------------------------------------------------
// Bindings
// ---------------------------------------------------------------------------

export interface AntViewBindings {
    /** A fixed value. The view reads nearly all of it, and a touch paints a square. */
    readonly model: AntModel;
    readonly width: number;
    readonly height: number;
}

// ---------------------------------------------------------------------------
// View
// ---------------------------------------------------------------------------

/** Draws the floor and the ant. It starts close up, and moves back as the ant gets farther from where it began. */
export function AntView({ model, width, height }: AntViewBindings): Container {
    const { columns, rows, colours } = model;
    const cells = new Uint8Array(columns * rows * 4);
    const picture = createShaderPicture({
        name: 'ant', width, height, numbers: ['uAcross', 'uFacing'], pairs: ['uAnt'], grid: { columns, rows, cells }, fragment: createFragment(columns, rows, height / width),
    });
    const view = new Container({ children: [picture.view] });
    view.cursor = 'pointer';
    let paintedAt = -1;
    listenToPointer({
        target: view,
        onPressed(x, y) {
            paintedAt = -1;
            paintSquare(x, y);
        },
        onMoved: paintSquare,
    });
    // Presentation state: how many squares the picture is across
    let across = findAcross();
    let drawnVersion = -1;
    setUpdate(view, (deltaMs) => {
        const target = findAcross();
        // It starts close up again at once, but moves back smoothly
        across = target < across - 1 && model.reach <= 1 ? target : across + (target - across) * (1 - Math.exp(-deltaMs / ZOOM_MS));
    });
    setRefresh(view, () => {
        if (model.version !== drawnVersion) {
            drawnVersion = model.version;
            for (let i = 0; i < colours.length; i++) cells[i * 4] = colours[i];
            picture.resendGrid();
        }
        picture.setNumber('uAcross', across);
        picture.setNumber('uFacing', model.facing);
        picture.setPair('uAnt', model.column, model.row);
        picture.apply();
    });
    return view;

    function findAcross(): number {
        return Math.min(columns, (rows * width) / height, Math.max(CLOSEST, 2 * model.reach + 6));
    }

    function paintSquare(x: number, y: number): void {
        const column = Math.floor(Math.floor(columns / 2) + 0.5 + ((x - width / 2) / width) * across);
        const row = Math.floor(Math.floor(rows / 2) + 0.5 + ((y - height / 2) / width) * across);
        const at = row * columns + column;
        // A drag paints each square once as it crosses it
        if (at === paintedAt) return;
        paintedAt = at;
        model.paintSquare(column, row);
    }
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

const CLOSEST = 13;
const ZOOM_MS = 700;

function createFragment(columns: number, rows: number, tallness: number): string {
    return `
const vec2 SIZE = vec2(${columns}.0, ${rows}.0);

vec3 ink(float number) {
    if (number < 0.5) return vec3(0.965, 0.945, 0.90);
    if (number < 1.5) return vec3(0.13, 0.15, 0.20);
    // The more rules, the more colours, from a warm one to a cool one and back
    float t = (number - 2.0) / 10.0;
    if (t < 0.25) return mix(vec3(0.86, 0.42, 0.24), vec3(0.95, 0.70, 0.32), t * 4.0);
    if (t < 0.6) return mix(vec3(0.95, 0.70, 0.32), vec3(0.35, 0.62, 0.55), (t - 0.25) / 0.35);
    return mix(vec3(0.35, 0.62, 0.55), vec3(0.24, 0.32, 0.55), (t - 0.6) / 0.4);
}

vec3 paint(vec2 at) {
    vec2 place = floor(0.5 * SIZE) + 0.5 + (at - 0.5) * vec2(1.0, ${tallness.toFixed(5)}) * uAcross;
    float pixel = fwidth(place.x);
    vec2 cell = floor(place);
    vec3 colour = vec3(0.965, 0.945, 0.90);
    if (all(greaterThanEqual(cell, vec2(0.0))) && all(lessThan(cell, SIZE))) colour = ink(floor(texelFetch(uGrid, ivec2(cell), 0).r * 255.0 + 0.5));
    // The joints of the floor, which fade out as the squares get small
    vec2 inside = abs(fract(place) - 0.5);
    float joint = clamp(0.5 + (max(inside.x, inside.y) - 0.475) / pixel, 0.0, 1.0);
    colour = mix(colour, vec3(0.80, 0.77, 0.71), joint * smoothstep(0.075, 0.03, pixel));

    // The ant, which never gets too small to see
    float size = max(1.0, uAcross / 42.0);
    vec2 from = (place - uAnt - 0.5) / size;
    float turn = 1.570796 * uFacing;
    from = vec2(from.x * cos(turn) + from.y * sin(turn), from.y * cos(turn) - from.x * sin(turn));
    vec2 side = vec2(abs(from.x), from.y);
    float body = min(length((from - vec2(0.0, 0.24)) * vec2(1.0, 0.78)) - 0.15, min(length(from) - 0.085, length(from + vec2(0.0, 0.20)) - 0.115));
    // Three legs on each side, and two feelers
    for (int i = 0; i < 4; i++) {
        vec2 hip = i == 3 ? vec2(0.04, -0.28) : vec2(0.05, 0.05 * float(i - 1));
        vec2 foot = i == 3 ? vec2(0.15, -0.45) : vec2(0.34, 0.24 * float(i - 1));
        vec2 along = foot - hip;
        float t = clamp(dot(side - hip, along) / dot(along, along), 0.0, 1.0);
        body = min(body, length(side - hip - along * t) - 0.022);
    }
    float edge = pixel / size;
    float halo = clamp(0.5 - (body - 0.075) / edge, 0.0, 1.0);
    colour = mix(colour, vec3(0.99, 0.97, 0.93), 0.92 * halo);
    return mix(colour, vec3(0.80, 0.18, 0.10), clamp(0.5 - body / edge, 0.0, 1.0));
}
`;
}
