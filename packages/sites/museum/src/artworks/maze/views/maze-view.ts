import { Container } from 'pixi.js';
import { listenToPointer } from '@mvtjs/game-kit/input/pixi';
import { setRefresh } from '@mvtjs/pixi';
import { createShaderPicture } from '../../shared';
import type { MazeModel } from '../models';

// ---------------------------------------------------------------------------
// Bindings
// ---------------------------------------------------------------------------

export interface MazeViewBindings {
    /** A fixed value. The view reads nearly all of it, and a touch asks for the way to a cell. */
    readonly model: MazeModel;
    readonly width: number;
    readonly height: number;
}

// ---------------------------------------------------------------------------
// View
// ---------------------------------------------------------------------------

/** Draws the maze from above, with its water coloured by how far it has run. */
export function MazeView({ model, width, height }: MazeViewBindings): Container {
    const { columns, rows, openings, depths, way } = model;
    const cells = new Uint8Array(columns * rows * 4);
    const picture = createShaderPicture({
        name: 'maze', width, height, numbers: ['uSwept', 'uIsGrowing'], pairs: ['uTip', 'uGoal'], grid: { columns, rows, cells }, fragment: createFragment(columns, rows),
    });
    const view = new Container({ children: [picture.view] });
    view.cursor = 'pointer';
    listenToPointer({
        target: view,
        onPressed: (x, y) => { model.findWayTo(findPlace(x / width, columns), findPlace(y / height, rows)); },
    });
    let drawnVersion = -1;
    setRefresh(view, () => {
        if (model.version !== drawnVersion) {
            drawnVersion = model.version;
            for (let i = 0; i < openings.length; i++) {
                cells[i * 4] = openings[i];
                cells[i * 4 + 1] = depths[i] & 255;
                cells[i * 4 + 2] = depths[i] >> 8;
                cells[i * 4 + 3] = way[i];
            }
            picture.resendGrid();
        }
        picture.setNumber('uSwept', model.swept);
        picture.setNumber('uIsGrowing', model.phase === 'growing' ? 1 : 0);
        picture.setPair('uTip', model.tip % columns, Math.floor(model.tip / columns));
        picture.setPair('uGoal', model.goal % columns, Math.floor(model.goal / columns));
        picture.apply();
    });
    return view;
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** How much of the picture is left round the maze, on each side. */
const MARGIN = 0.035;

/** Returns the column or the row at a place across or down the picture, from 0 to 1. */
function findPlace(share: number, count: number): number {
    return Math.floor(((share - MARGIN) / (1 - 2 * MARGIN)) * count);
}

function createFragment(columns: number, rows: number): string {
    return `
const vec2 SIZE = vec2(${columns}.0, ${rows}.0);
const float MARGIN = ${MARGIN};
const float WALL = 0.13;

float digit(float number, float place) {
    return mod(floor(number / place), 2.0);
}

vec3 paint(vec2 at) {
    vec3 stone = mix(vec3(0.115, 0.13, 0.20), vec3(0.085, 0.095, 0.16), at.y);
    vec2 place = (at - MARGIN) / (1.0 - 2.0 * MARGIN) * SIZE;
    vec2 cell = floor(place);
    vec2 from = fract(place) - 0.5;
    float pixel = fwidth(place.x);
    if (any(lessThan(cell, vec2(0.0))) || any(greaterThanEqual(cell, SIZE))) return stone;
    vec4 facts = floor(texelFetch(uGrid, ivec2(cell), 0) * 255.0 + 0.5);
    // The broom goes across from the top left to the bottom right, and leaves bare stone
    float along = (at.x + at.y) * 0.5;
    float broom = uSwept * 1.12 - 0.06;
    if (facts.r < 0.5 || (uSwept > 0.0 && along < broom)) return stone;

    // How far a place is inside the hall, which reaches the cell's edge wherever there's an opening
    float half_ = 0.5 - WALL;
    vec2 ways = vec2(from.x > 0.0 ? digit(facts.r, 2.0) : digit(facts.r, 8.0), from.y > 0.0 ? digit(facts.r, 4.0) : digit(facts.r, 1.0));
    vec2 away = abs(from);
    float hall = length(max(away - half_ + 0.1, 0.0)) - 0.1;
    if (ways.x > 0.5) hall = min(hall, away.y - half_);
    if (ways.y > 0.5) hall = min(hall, away.x - half_);
    float cover = clamp(0.5 - hall / pixel, 0.0, 1.0);

    vec3 floor_ = vec3(0.90, 0.87, 0.80);
    float depth = facts.g + 256.0 * facts.b;
    if (depth > 0.5) {
        float t = depth / (0.3 * SIZE.x * SIZE.y);
        vec3 water = mix(vec3(0.55, 0.86, 0.86), vec3(0.18, 0.52, 0.74), smoothstep(0.0, 0.45, t));
        water = mix(water, vec3(0.42, 0.28, 0.62), smoothstep(0.35, 1.0, t));
        floor_ = water;
    }
    vec3 colour = mix(stone, floor_, cover);

    // The way through, as a rope
    float rope = 1.0;
    if (facts.a > 0.5) {
        rope = length(from);
        if (digit(facts.a, 1.0) > 0.5) rope = min(rope, length(vec2(from.x, max(from.y, 0.0))));
        if (digit(facts.a, 2.0) > 0.5) rope = min(rope, length(vec2(min(from.x, 0.0), from.y)));
        if (digit(facts.a, 4.0) > 0.5) rope = min(rope, length(vec2(from.x, min(from.y, 0.0))));
        if (digit(facts.a, 8.0) > 0.5) rope = min(rope, length(vec2(max(from.x, 0.0), from.y)));
    }
    colour = mix(colour, vec3(0.10, 0.12, 0.22), 0.55 * clamp(0.5 - (rope - 0.20) / pixel, 0.0, 1.0));
    colour = mix(colour, vec3(1.0, 0.84, 0.36), clamp(0.5 - (rope - 0.125) / pixel, 0.0, 1.0));
    float isAtEnd = step(length(cell - uGoal), 0.1) * (1.0 - uIsGrowing);
    colour = mix(colour, vec3(0.93, 0.32, 0.24), isAtEnd * clamp(0.5 - (length(from) - 0.27) / pixel, 0.0, 1.0));
    float isTip = step(length(cell - uTip), 0.1) * uIsGrowing;
    colour = mix(colour, vec3(0.95, 0.55, 0.16), isTip * cover);
    // A little dust in front of the broom
    if (uSwept > 0.0) colour = mix(vec3(0.62, 0.58, 0.55), colour, smoothstep(0.0, 0.035, along - broom));
    return colour;
}
`;
}
