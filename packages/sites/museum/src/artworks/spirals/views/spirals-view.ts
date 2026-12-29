import { Container } from 'pixi.js';
import { listenToPointer } from '@mvtjs/game-kit/input/pixi';
import { setRefresh } from '@mvtjs/pixi';
import { createShaderPicture } from '../../shared';
import type { SpiralsModel } from '../models';

// ---------------------------------------------------------------------------
// Bindings
// ---------------------------------------------------------------------------

export interface SpiralsViewBindings {
    /** A fixed value. The view reads nearly all of it, and a touch muddles the cells. */
    readonly model: SpiralsModel;
    readonly width: number;
    readonly height: number;
}

// ---------------------------------------------------------------------------
// View
// ---------------------------------------------------------------------------

/** Draws each kind as smooth shapes of one colour, by blending how much of each kind there is round a place. */
export function SpiralsView({ model, width, height }: SpiralsViewBindings): Container {
    const { columns, rows, kinds } = model;
    const cells = new Uint8Array(columns * rows * 4);
    const picture = createShaderPicture({ name: 'spirals', width, height, grid: { columns, rows, cells }, fragment: FRAGMENT });
    const view = new Container({ children: [picture.view] });
    view.cursor = 'pointer';
    listenToPointer({ target: view, onPressed: muddle, onMoved: muddle });
    let drawnVersion = -1;
    setRefresh(view, () => {
        if (model.version === drawnVersion) return;
        drawnVersion = model.version;
        cells.fill(0);
        for (let i = 0; i < kinds.length; i++) cells[i * 4 + kinds[i]] = 255;
        picture.resendGrid();
    });
    return view;

    function muddle(x: number, y: number): void {
        model.muddle((x / width) * columns, (y / height) * rows);
    }
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

const FRAGMENT = `
vec3 paint(vec2 at) {
    vec4 most = readGrid(at);
    float best = -1.0;
    float second = -1.0;
    vec3 colour = vec3(0.0);
    for (int i = 0; i < 4; i++) {
        float amount = i == 0 ? most.r : i == 1 ? most.g : i == 2 ? most.b : most.a;
        if (amount > best) {
            second = best;
            best = amount;
            colour = i == 0 ? vec3(0.16, 0.26, 0.40) : i == 1 ? vec3(0.96, 0.89, 0.74) : i == 2 ? vec3(0.88, 0.30, 0.22) : vec3(0.13, 0.55, 0.53);
        } else {
            second = max(second, amount);
        }
    }
    // Where two kinds are nearly level, their shapes meet, and a thin line of paint shows between them
    float lead = best - second;
    float pixel = max(fwidth(lead), 0.0001);
    colour *= 0.90 + 0.12 * smoothstep(0.0, 0.6, lead);
    return mix(vec3(0.09, 0.10, 0.14), colour, clamp((lead - 0.05) / pixel, 0.0, 1.0));
}
`;
