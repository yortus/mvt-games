import { Container } from 'pixi.js';
import { listenToPointer } from '@mvtjs/game-kit/input/pixi';
import { setRefresh } from '@mvtjs/pixi';
import { createShaderPicture } from '../../shared';
import { MAX_CRUMBS, type SlimeMouldModel } from '../models';

// ---------------------------------------------------------------------------
// Bindings
// ---------------------------------------------------------------------------

export interface SlimeMouldViewBindings {
    /** A fixed value. The view reads nearly all of it, and a touch drops a crumb. */
    readonly model: SlimeMouldModel;
    readonly width: number;
    readonly height: number;
}

// ---------------------------------------------------------------------------
// View
// ---------------------------------------------------------------------------

/** Draws the mould as wet yellow veins, raised where it's thickest, on dark ground with oat flakes. */
export function SlimeMouldView({ model, width, height }: SlimeMouldViewBindings): Container {
    const { cellsAcross } = model;
    const cells = new Uint8Array(cellsAcross * cellsAcross * 4);
    const picture = createShaderPicture({
        name: 'slime-mould', width, height, tripleLists: { uCrumbs: MAX_CRUMBS }, grid: { columns: cellsAcross, rows: cellsAcross, cells }, fragment: FRAGMENT,
    });
    const view = new Container({ children: [picture.view] });
    view.cursor = 'pointer';
    listenToPointer({ target: view, onPressed: (x, y) => model.dropCrumb(x / width, y / height) });
    let drawnVersion = -1;
    setRefresh(view, () => {
        const { version, thickness, crumbs } = model;
        if (version === drawnVersion) return;
        drawnVersion = version;
        for (let i = 0; i < thickness.length; i++) cells[i * 4] = Math.min(255, 255 * thickness[i]);
        picture.resendGrid();
        picture.setTripleList('uCrumbs', crumbs);
        picture.apply();
    });
    return view;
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

float raise(vec2 at) {
    float thick = readGrid(at).r;
    return smoothstep(0.16, 0.85, thick);
}

vec3 paint(vec2 at) {
    float rough = cloud(at * 9.0) * 0.5 + cloud(at * 31.0) * 0.3 + cloud(at * 90.0) * 0.2;
    vec3 colour = mix(vec3(0.055, 0.050, 0.060), vec3(0.17, 0.135, 0.12), rough);
    float high = raise(at);
    // A thin film spreads wherever it has been
    colour = mix(colour, vec3(0.46, 0.36, 0.06), 0.45 * smoothstep(0.04, 0.45, readGrid(at).r));
    const float STEP = 0.003;
    vec2 slope = vec2(raise(at + vec2(STEP, 0.0)) - raise(at - vec2(STEP, 0.0)), raise(at + vec2(0.0, STEP)) - raise(at - vec2(0.0, STEP)));
    vec3 facing = normalize(vec3(-slope * 3.2, 1.0));
    float light = max(0.0, dot(facing, normalize(vec3(-0.5, -0.6, 0.75))));
    float shine = pow(max(0.0, dot(facing, normalize(vec3(-0.32, -0.40, 0.9)))), 40.0);
    vec3 mould = mix(vec3(0.78, 0.55, 0.03), vec3(1.0, 0.88, 0.22), high) * (0.35 + 0.80 * light) + vec3(1.0, 1.0, 0.85) * 0.35 * shine * high;
    mould *= 0.80 + 0.32 * cloud(at * 38.0);
    colour = mix(colour, mould, smoothstep(0.02, 0.26, high));
    // The oat flakes, each a little different in shape
    for (int i = 0; i < ${MAX_CRUMBS}; i++) {
        vec3 crumb = uCrumbs[i];
        if (crumb.z == 0.0) continue;
        vec2 away = at - crumb.xy;
        float angle = atan(away.y, away.x) + crumb.x * 40.0;
        float edge = crumb.z * (1.0 + 0.16 * sin(angle * 2.0) + 0.06 * sin(angle * 5.0));
        float reach = length(away);
        colour *= 1.0 - 0.6 * smoothstep(edge * 1.5, edge * 0.8, length(away - vec2(0.004, 0.006)));
        vec3 flake = mix(vec3(0.93, 0.84, 0.66), vec3(0.74, 0.60, 0.40), smoothstep(0.3, 1.0, reach / edge));
        flake *= 0.85 + 0.25 * cloud(away * 260.0 + crumb.xy * 50.0);
        colour = mix(colour, flake, smoothstep(edge, edge * 0.9, reach));
    }
    return colour;
}
`;
