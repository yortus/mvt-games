import { Container } from 'pixi.js';
import { listenToPointer } from '@mvtjs/game-kit/input/pixi';
import { setRefresh } from '@mvtjs/pixi';
import { createShaderPicture } from '../../shared';
import { type FewColoursModel, SUNSET_COLUMNS, SUNSET_ROWS } from '../models';

// ---------------------------------------------------------------------------
// Bindings
// ---------------------------------------------------------------------------

export interface FewColoursViewBindings {
    /** A fixed value. The view reads nearly all of it, and a touch holds the magnifying glass. */
    readonly model: FewColoursModel;
    readonly width: number;
    readonly height: number;
}

// ---------------------------------------------------------------------------
// View
// ---------------------------------------------------------------------------

/** Draws the picture's squares, with a strip of its colours below them, and a magnifying glass where the visitor touches it. */
export function FewColoursView({ model, width, height }: FewColoursViewBindings): Container {
    const rows = SUNSET_ROWS + STRIP_ROWS;
    const cells = new Uint8Array(SUNSET_COLUMNS * rows * 4);
    const picture = createShaderPicture({
        name: 'few-colours', width, height, grid: { columns: SUNSET_COLUMNS, rows, cells }, pairs: ['uGlass'], numbers: ['uHeld'], fragment: createFragment(rows),
    });
    const view = new Container({ children: [picture.view] });
    view.cursor = 'pointer';
    listenToPointer({ target: view, onPressed: hold, onMoved: hold, onReleased: model.putGlassAway });
    let drawnVersion = -1;
    setRefresh(view, () => {
        picture.setPair('uGlass', model.glassX, model.glassY);
        picture.setNumber('uHeld', model.isGlassHeld ? 1 : 0);
        picture.apply();
        if (model.version === drawnVersion) return;
        drawnVersion = model.version;
        const { painted, palette } = model;
        for (let i = 0; i < SUNSET_COLUMNS * SUNSET_ROWS; i++) setCell(i, painted, i);
        for (let row = SUNSET_ROWS + 2; row < rows; row++) {
            for (let column = 0; column < SUNSET_COLUMNS; column++) {
                setCell(row * SUNSET_COLUMNS + column, palette, Math.floor((column / SUNSET_COLUMNS) * (palette.length / 3)));
            }
        }
        picture.resendGrid();
    });
    return view;

    function setCell(cell: number, colours: Float32Array, index: number): void {
        for (let part = 0; part < 3; part++) cells[cell * 4 + part] = Math.round(colours[index * 3 + part] * 255);
    }

    function hold(x: number, y: number): void {
        model.holdGlass((x / width) * SUNSET_COLUMNS, (y / height) * rows);
    }
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** The strip of colours at the bottom, with a dark line two squares thick over it. */
const STRIP_ROWS = 8;

function createFragment(rows: number): string {
    return `
const vec2 SIZE = vec2(${SUNSET_COLUMNS}.0, ${rows}.0);
/** How wide the glass is, in squares, and how many times larger things look through it. */
const float RADIUS = 21.0;
const float ZOOM = 6.0;

vec3 paint(vec2 at) {
    vec2 place = at * SIZE;
    float away = distance(place, uGlass) / RADIUS;
    float pixel = fwidth(place.x);
    bool isInside = uHeld > 0.5 && away < 1.0;
    if (isInside) place = uGlass + (place - uGlass) / ZOOM;
    vec3 colour = texelFetch(uGrid, clamp(ivec2(place), ivec2(0), ivec2(SIZE) - 1), 0).rgb;
    if (uHeld < 0.5) return colour;
    if (isInside) {
        // Thin lines between the squares, and a little shine on the glass
        vec2 edge = abs(fract(place) - 0.5);
        colour *= 1.0 - 0.18 * smoothstep(0.44, 0.49, max(edge.x, edge.y));
        colour += 0.10 * smoothstep(0.55, 0.0, distance((at * SIZE - uGlass) / RADIUS, vec2(-0.45, -0.5)));
    }
    float rim = abs(away - 1.0) * RADIUS;
    colour = mix(colour, vec3(0.93, 0.90, 0.84), 1.0 - smoothstep(0.55, 0.55 + pixel, rim));
    return colour * (away > 1.0 ? 1.0 - 0.35 * exp(-(away - 1.0) * 9.0) : 1.0);
}
`;
}
