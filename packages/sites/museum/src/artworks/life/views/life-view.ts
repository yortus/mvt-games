import { Container } from 'pixi.js';
import { listenToPointer } from '@mvtjs/game-kit/input/pixi';
import { setRefresh } from '@mvtjs/pixi';
import { createShaderPicture } from '../../shared';
import type { LifeModel } from '../models';

// ---------------------------------------------------------------------------
// Bindings
// ---------------------------------------------------------------------------

export interface LifeViewBindings {
    /** A fixed value. The view reads nearly all of it, and a touch scatters some life. */
    readonly model: LifeModel;
    readonly width: number;
    readonly height: number;
}

// ---------------------------------------------------------------------------
// View
// ---------------------------------------------------------------------------

/** Draws each living square by how long it has lived, and lets the dead ones fade like embers. */
export function LifeView({ model, width, height }: LifeViewBindings): Container {
    const { columns, rows } = model;
    const cells = new Uint8Array(columns * rows * 4);
    const picture = createShaderPicture({ name: 'life', width, height, grid: { columns, rows, cells }, fragment: createFragment(columns, rows) });
    const view = new Container({ children: [picture.view] });
    view.cursor = 'pointer';
    listenToPointer({ target: view, onPressed: scatter, onMoved: scatter });
    let drawnVersion = -1;
    setRefresh(view, () => {
        const { version, lives } = model;
        if (version === drawnVersion) return;
        drawnVersion = version;
        for (let i = 0; i < lives.length; i++) {
            const life = lives[i];
            cells[i * 4] = life > 0 ? Math.min(255, life) : 0;
            cells[i * 4 + 1] = life < 0 ? Math.min(255, -life) : 0;
        }
        picture.resendGrid();
    });
    return view;

    function scatter(x: number, y: number): void {
        model.scatter((x / width) * columns, (y / height) * rows);
    }
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

function createFragment(columns: number, rows: number): string {
    return `
vec3 paint(vec2 at) {
    vec2 place = at * vec2(${columns}.0, ${rows}.0);
    vec4 square = texelFetch(uGrid, ivec2(place), 0) * 255.0;
    vec2 inside = abs(fract(place) - 0.5);
    float pixel = max(fwidth(place.x), 0.0001);
    // A square with its corners rounded off
    float edge = length(max(inside - 0.26, 0.0)) - 0.18;
    float cover = clamp(0.5 - edge / pixel, 0.0, 1.0);
    vec3 night = mix(vec3(0.035, 0.065, 0.115), vec3(0.06, 0.085, 0.16), at.y);
    vec3 colour = mix(night, night * 1.35, cover);
    if (square.g > 0.5) {
        float ember = exp(-0.11 * square.g);
        colour += cover * ember * mix(vec3(0.30, 0.10, 0.34), vec3(0.62, 0.17, 0.22), ember);
        // A place that has ever lived stays a little lighter
        colour += cover * vec3(0.012, 0.026, 0.045);
    }
    if (square.r > 0.5) {
        float age = log2(square.r) / 8.0;
        vec3 alive = mix(vec3(1.0, 0.95, 0.74), vec3(1.0, 0.66, 0.26), smoothstep(0.0, 0.3, age));
        alive = mix(alive, vec3(0.93, 0.36, 0.30), smoothstep(0.25, 0.6, age));
        alive = mix(alive, vec3(0.22, 0.60, 0.66), smoothstep(0.6, 0.95, age));
        colour = mix(colour, alive, cover);
    }
    return colour;
}
`;
}
