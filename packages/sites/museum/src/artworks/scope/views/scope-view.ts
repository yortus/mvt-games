import { Container } from 'pixi.js';
import { listenToPointer } from '@mvtjs/game-kit/input/pixi';
import { setRefresh } from '@mvtjs/pixi';
import { createLinesPicture, createShaderPicture } from '../../shared';
import type { ScopeModel } from '../models';

// ---------------------------------------------------------------------------
// Bindings
// ---------------------------------------------------------------------------

export interface ScopeViewBindings {
    /** A fixed value. The view reads all of it, and a drag turns the figure. */
    readonly model: ScopeModel;
    readonly width: number;
    readonly height: number;
}

// ---------------------------------------------------------------------------
// View
// ---------------------------------------------------------------------------

/** Draws the screen and its grid with a shader, and the spot's path as lines of light, which are brighter where it moves slowly. */
export function ScopeView({ model, width, height }: ScopeViewBindings): Container {
    const screen = createShaderPicture({ name: 'scope', width, height, fragment: FRAGMENT });
    const layers = [{ size: 0.100, bright: 0.16 }, { size: 0.015, bright: 1 }].map(({ size, bright }) => {
        const path = createLinesPicture({
            name: 'scope-path',
            lineCount: LINE_COUNT * ECHO_COUNT,
            isLight: true,
            isSoft: true,
            numbers: ['uSize', 'uBright', 'uSlip', 'uDetune', 'uHeight'],
            pairs: ['uNotes'],
            place: PLACE_LINE,
        });
        path.setNumber('uHeight', height);
        path.setNumber('uSize', size);
        path.setNumber('uBright', bright);
        return path;
    });
    const view = new Container({ children: [screen.view, ...layers.map((path) => path.view)] });
    view.cursor = 'pointer';
    let fromX = 0;
    listenToPointer({
        target: view,
        onPressed: (x) => { fromX = x; },
        onMoved: (x) => {
            model.turnBy(((x - fromX) / width) * 2 * Math.PI);
            fromX = x;
        },
    });
    setRefresh(view, () => {
        const { across, up, slip, detune } = model;
        for (let i = 0; i < layers.length; i++) {
            const path = layers[i];
            path.setPair('uNotes', across, up);
            path.setNumber('uSlip', slip);
            path.setNumber('uDetune', detune);
            path.apply();
        }
    });
    return view;
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** How many lines the figure is made of, and how many fading echoes of it the screen still shows as it turns. */
const LINE_COUNT = 720;
const ECHO_COUNT = 4;

const PLACE_LINE = `
const float LINES = ${LINE_COUNT}.0;
const float ROUND = 6.2831853;

vec2 findSpot(float at, float slip) {
    vec2 spot = 0.36 * sin(vec2(uNotes.x * at + slip, uNotes.y * at));
    // The glass bulges, so the figure does too
    return 0.5 + spot * (1.0 + 0.16 * dot(spot, spot));
}

void placeLine(float line, float end, out vec2 from, out vec2 to, out float width, out vec4 colour) {
    float echo = floor(line / ${LINE_COUNT}.0);
    float slip = uSlip - 0.045 * echo * uDetune;
    float at = mod(line, LINES) / LINES * ROUND;
    from = findSpot(at, slip) * uHeight;
    to = findSpot(at + ROUND / LINES, slip) * uHeight;
    // The beam leaves more light where it lingers
    float speed = length(uNotes * cos(vec2(uNotes.x * at + slip, uNotes.y * at)));
    float linger = clamp(1.9 / (0.55 + speed), 0.40, 1.6);
    width = uSize * uHeight * (0.85 + 0.15 * linger);
    float faded = echo > 0.0 ? 0.26 * pow(0.6, echo) * min(1.0, 8.0 * uDetune) : 1.0;
    colour = vec4(mix(vec3(0.16, 1.0, 0.50), vec3(0.75, 1.0, 0.86), clamp(linger - 0.6, 0.0, 1.0) * step(echo, 0.5) * uBright), uBright * faded * linger * 0.85);
}
`;

const FRAGMENT = `
vec3 paint(vec2 at) {
    // A dark bezel, round a screen whose sides bulge a little
    vec2 out2 = pow(abs(at - 0.5) / 0.468, vec2(6.0));
    float edge = 0.468 * (pow(out2.x + out2.y, 1.0 / 6.0) - 1.0);
    vec3 colour = vec3(0.030, 0.032, 0.036) * (1.0 - 0.5 * at.y);
    colour += vec3(0.05) * smoothstep(0.012, 0.0, abs(edge - 0.012));
    if (edge < 0.0) {
        float far = length(at - 0.5);
        colour = mix(vec3(0.010, 0.050, 0.034), vec3(0.003, 0.016, 0.012), smoothstep(0.0, 0.55, far));
        // The grid that's printed on the glass
        vec2 seen = at - 0.5;
        seen *= 1.0 - 0.14 * dot(seen, seen);
        vec2 cells = seen * 11.0;
        vec2 line = abs(fract(cells + 0.5) - 0.5) / 11.0;
        float grid = smoothstep(0.0016, 0.0004, min(line.x, line.y)) * step(max(abs(cells.x), abs(cells.y)), 4.55);
        vec2 tick = abs(fract(cells * 5.0 + 0.5) - 0.5) / 55.0;
        float ticks = step(abs(seen.y), 0.008) * smoothstep(0.0014, 0.0004, tick.x) + step(abs(seen.x), 0.008) * smoothstep(0.0014, 0.0004, tick.y);
        colour += vec3(0.03, 0.13, 0.09) * max(grid, min(1.0, ticks) * 0.9 * step(max(abs(cells.x), abs(cells.y)), 4.05));
        colour *= smoothstep(0.0, -0.05, edge) * 0.5 + 0.5;
    }
    return colour;
}
`;
