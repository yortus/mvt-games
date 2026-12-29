import { Container } from 'pixi.js';
import { listenToPointer } from '@mvtjs/game-kit/input/pixi';
import { setRefresh } from '@mvtjs/pixi';
import { createLinesPicture, createShaderPicture } from '../../shared';
import { type FirefliesModel, FIREFLY_COUNT, WOOD_WIDTH } from '../models';

// ---------------------------------------------------------------------------
// Bindings
// ---------------------------------------------------------------------------

export interface FirefliesViewBindings {
    /** A fixed value. The view reads nearly all of it, and a touch startles the fireflies. */
    readonly model: FirefliesModel;
    readonly width: number;
    readonly height: number;
}

// ---------------------------------------------------------------------------
// View
// ---------------------------------------------------------------------------

/** Draws the wood with a shader, lit by the fireflies near each part of it, and the fireflies as dots of light. */
export function FirefliesView({ model, width, height }: FirefliesViewBindings): Container {
    // How much light falls on each part of the wood
    const sums = new Float32Array(COLUMNS * ROWS);
    const cells = new Uint8Array(COLUMNS * ROWS * 4);
    const wood = createShaderPicture({ name: 'fireflies', width, height, numbers: ['uShape'], grid: { columns: COLUMNS, rows: ROWS, cells }, fragment: FRAGMENT });
    wood.setNumber('uShape', width / height);
    wood.apply();
    // Each firefly is a small bright dot, with a glow round it
    const layers = [{ size: 0.170, bright: 0.50 }, { size: 0.026, bright: 1 }].map(({ size, bright }) => {
        const dots = createLinesPicture({
            name: 'fireflies-dots',
            lineCount: FIREFLY_COUNT,
            spots: { aPlace: model.places },
            facts: { aLight: model.lights },
            isLight: true,
            isSoft: true,
            hasRoundEnds: true,
            numbers: ['uHeight', 'uSize', 'uBright'],
            place: PLACE_DOT,
        });
        dots.setNumber('uHeight', height);
        dots.setNumber('uSize', size);
        dots.setNumber('uBright', bright);
        dots.apply();
        return dots;
    });
    const view = new Container({ children: [wood.view, ...layers.map((dots) => dots.view)] });
    view.cursor = 'pointer';
    listenToPointer({
        target: view,
        onPressed: (x, y) => model.startle(x / height, y / height),
        onMoved: (x, y) => model.startle(x / height, y / height),
    });
    let drawnVersion = -1;
    setRefresh(view, () => {
        if (model.version === drawnVersion) return;
        drawnVersion = model.version;
        lightWood();
        wood.resendGrid();
        for (let i = 0; i < layers.length; i++) {
            layers[i].resend('aPlace');
            layers[i].resend('aLight');
        }
    });
    return view;

    function lightWood(): void {
        const { places, lights } = model;
        sums.fill(0);
        for (let i = 0; i < FIREFLY_COUNT; i++) {
            if (lights[i] < 0.02) continue;
            const x = (places[i * 2] / WOOD_WIDTH) * COLUMNS - 0.5;
            const y = places[i * 2 + 1] * ROWS - 0.5;
            const [left, top] = [Math.round(x), Math.round(y)];
            for (let row = Math.max(0, top - 3); row <= Math.min(ROWS - 1, top + 3); row++) {
                for (let column = Math.max(0, left - 3); column <= Math.min(COLUMNS - 1, left + 3); column++) {
                    const far = (column - x) ** 2 + (row - y) ** 2;
                    sums[row * COLUMNS + column] += lights[i] / (1 + 0.9 * far);
                }
            }
        }
        for (let i = 0; i < sums.length; i++) cells[i * 4] = 255 * (1 - Math.exp(-0.55 * sums[i]));
    }
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** The grid that the wood's light is worked out on. */
const COLUMNS = 48;
const ROWS = 32;

const PLACE_DOT = `
void placeLine(float line, float end, out vec2 from, out vec2 to, out float width, out vec4 colour) {
    from = to = aPlace * uHeight;
    // The ones further down are nearer
    float near = smoothstep(0.30, 0.92, aPlace.y);
    width = uSize * mix(0.55, 1.25, near) * (0.75 + 0.25 * aLight) * uHeight;
    colour = vec4(mix(vec3(0.62, 1.0, 0.22), vec3(1.0, 1.0, 0.62), aLight * uBright * 0.7), uBright * (0.015 + aLight) * mix(0.65, 1.0, near));
}
`;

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

vec3 paint(vec2 at) {
    vec2 place = vec2(at.x * uShape, at.y);
    float light = readGrid(at).r;
    // The last of the dusk, between the trunks
    vec3 colour = mix(vec3(0.046, 0.082, 0.135), vec3(0.018, 0.038, 0.052), smoothstep(0.05, 0.75, at.y));
    colour *= 0.75 + 0.5 * noise(place * vec2(3.0, 5.0));
    vec3 glow = vec3(1.0, 1.6, 0.36);
    colour += glow * light * 0.07;
    // Trunks, from the furthest to the nearest. Nearer ones are darker, wider and further apart
    for (int layer = 0; layer < 4; layer++) {
        float near = float(layer) / 3.0;
        float apart = mix(0.075, 0.36, near);
        float cell = floor(place.x / apart + 0.37 * float(layer));
        for (float i = -1.0; i <= 1.0; i++) {
            float one = cell + i;
            float middle = (one + 0.2 + 0.6 * pick(vec2(one, float(layer))) - 0.37 * float(layer)) * apart;
            float foot = mix(0.46, 0.90, near) + 0.04 * pick(vec2(one, 20.0));
            float wide = mix(0.006, 0.030, near) * (0.7 + 0.7 * pick(vec2(one, 30.0 + float(layer))));
            wide *= 1.0 + 1.6 * exp(-(foot - at.y) * 22.0);
            float lean = (pick(vec2(one, 40.0)) - 0.5) * 0.10 * (foot - at.y) + 0.004 * sin(at.y * 14.0 + one);
            float side = (place.x - middle - lean) / wide;
            if (abs(side) > 1.0 || at.y > foot || (pick(vec2(one, 50.0 + float(layer))) < 0.18)) continue;
            vec3 bark = mix(vec3(0.026, 0.050, 0.070), vec3(0.006, 0.011, 0.015), near);
            float rough = noise(vec2(side * 2.5 + one * 7.0, at.y * mix(60.0, 22.0, near)));
            float round = sqrt(1.0 - side * side);
            colour = bark * (0.7 + 0.6 * rough) + glow * light * (0.10 + 0.26 * round) * (0.45 + 0.75 * rough) * mix(0.6, 1.0, near);
        }
        // Ferns and grass at the foot of each row of trees
        float ground = mix(0.50, 0.93, near);
        float blades = noise(vec2(place.x * mix(120.0, 46.0, near) + 9.0 * float(layer), 3.0 + float(layer)));
        float tops = ground - mix(0.02, 0.065, near) * blades - 0.03 * noise(vec2(place.x * 5.0, 9.0 + float(layer)));
        if (at.y > tops) {
            float under = (at.y - tops) / (0.05 + 0.10 * near);
            vec3 leaf = mix(vec3(0.010, 0.024, 0.024), vec3(0.004, 0.010, 0.009), near);
            colour = leaf + glow * light * 0.30 * exp(-1.6 * under) * (0.4 + 0.8 * blades);
        }
    }
    return colour;
}
`;
