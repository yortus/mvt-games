import type { Geometry, Mesh, Shader } from 'pixi.js';
import { createShaderPicture } from './create-shader-picture';

// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

/** A bare canvas, with the weave of its threads, to paint on. */
export interface CanvasPicture {
    readonly view: Mesh<Geometry, Shader>;
    readonly setColour: (colour: number) => void;
}

// ---------------------------------------------------------------------------
// Factory
// ---------------------------------------------------------------------------

export function createCanvasPicture({ width, height }: { readonly width: number; readonly height: number }): CanvasPicture {
    const { view, setTriple, setPair, apply } = createShaderPicture({ name: 'canvas', width, height, pairs: ['uSize'], triples: ['uColour'], fragment: FRAGMENT });
    setPair('uSize', width, height);
    return {
        view,
        setColour(colour) {
            setTriple('uColour', [((colour >> 16) & 255) / 255, ((colour >> 8) & 255) / 255, (colour & 255) / 255]);
            apply();
        },
    };
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

const FRAGMENT = `
float pick(vec2 cell) {
    return fract(sin(dot(cell, vec2(127.1, 311.7))) * 43758.5453);
}

vec3 paint(vec2 at) {
    // Threads that go over and under each other
    vec2 thread = at * uSize / 3.0;
    vec2 cell = floor(thread);
    vec2 part = fract(thread) - 0.5;
    float isOver = mod(cell.x + cell.y, 2.0);
    float round = isOver > 0.5 ? part.x : part.y;
    float light = 0.93 + 0.11 * (0.5 - 2.0 * round * round) + 0.06 * (pick(cell) - 0.5);
    return uColour * light;
}
`;
