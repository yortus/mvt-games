import type { Container } from 'pixi.js';
import { listenToPointer } from '@mvtjs/game-kit/input/pixi';
import { setRefresh } from '@mvtjs/pixi';
import { createShaderPicture } from '../../shared';
import { GRID_COLUMNS, GRID_ROWS, type WetPaperModel } from '../models';

// ---------------------------------------------------------------------------
// Bindings
// ---------------------------------------------------------------------------

export interface WetPaperViewBindings {
    /** A fixed value, whose cells the view draws. A touch adds a drop. */
    readonly model: WetPaperModel;
    readonly width: number;
    readonly height: number;
}

// ---------------------------------------------------------------------------
// View
// ---------------------------------------------------------------------------

/** Draws the paper, with the paint on it, and a sheen where it's wet. */
export function WetPaperView({ model, width, height }: WetPaperViewBindings): Container {
    const { view, setNumber, setPair, apply, resendGrid } = createShaderPicture({
        name: 'wet-paper', width, height, fragment: FRAGMENT, numbers: ['uStrength'], pairs: ['uSize'],
        grid: { columns: GRID_COLUMNS, rows: GRID_ROWS, cells: model.cells },
    });
    view.cursor = 'pointer';
    let lastX = 0;
    let lastY = 0;
    listenToPointer({ target: view, onPressed: addDrop, onMoved: (x, y) => {
        if (Math.hypot(x - lastX, y - lastY) > 0.07 * height) addDrop(x, y);
    } });
    setPair('uSize', width, height);
    let drawnVersion = -1;
    setRefresh(view, () => {
        if (model.version !== drawnVersion) resendGrid();
        drawnVersion = model.version;
        setNumber('uStrength', model.strength);
        apply();
    });
    return view;

    function addDrop(x: number, y: number): void {
        lastX = x;
        lastY = y;
        model.addDrop(x / width, y / height);
    }
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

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

/** The bumps of the paper, from 0 to 1. */
float findTooth(vec2 place) {
    return 0.6 * noise(place * 0.23) + 0.4 * noise(place * 0.52);
}

vec3 paint(vec2 at) {
    vec2 place = at * uSize;
    float tooth = findTooth(place);
    // The paint's edge follows the bumps
    vec4 cell = readGrid(at + (vec2(noise(place * 0.08), noise(place * 0.08 + 50.0)) - 0.5) * 9.0 / uSize);
    vec3 taken = cell.rgb * 2.3182 * uStrength;
    // Grains of colour gather in the hollows
    taken *= 0.80 + 0.42 * (1.0 - tooth);
    float light = findTooth(place + vec2(1.6, 1.6)) - tooth;
    vec3 paper = vec3(0.985, 0.972, 0.940) * (1.0 + 0.10 * light);
    vec3 colour = paper * exp(-1.55 * taken);
    // Wet paper is a little darker, and shines where the water bulges
    float wet = smoothstep(0.02, 0.30, cell.a);
    vec2 slope = vec2(dFdx(cell.a), dFdy(cell.a));
    colour *= 1.0 - 0.055 * wet;
    return colour + wet * clamp((slope.x + slope.y) * 2.2, 0.0, 0.10);
}
`;
