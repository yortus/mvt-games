import type { Container } from 'pixi.js';
import { listenToPointer } from '@mvtjs/game-kit/input/pixi';
import { setRefresh } from '@mvtjs/pixi';
import { createShaderPicture } from '../../shared';
import { type AuroraModel, RIPPLE_COUNT } from '../models';

// ---------------------------------------------------------------------------
// Bindings
// ---------------------------------------------------------------------------

export interface AuroraViewBindings {
    /** A fixed value. The view reads nearly all of it, and a touch sends out a ripple. */
    readonly model: AuroraModel;
    readonly width: number;
    readonly height: number;
}

// ---------------------------------------------------------------------------
// View
// ---------------------------------------------------------------------------

/** Draws the lights over a frozen lake, with a shader. */
export function AuroraView({ model, width, height }: AuroraViewBindings): Container {
    const { view, setNumber, setTripleList, apply } = createShaderPicture({
        name: 'aurora', width, height, numbers: ['uStrength', 'uDrift', 'uShape'], tripleLists: { uRipples: RIPPLE_COUNT }, fragment: FRAGMENT,
    });
    setNumber('uShape', width / height);
    view.cursor = 'pointer';
    listenToPointer({ target: view, onPressed: (x) => model.ripple(x / width), onMoved: (x) => model.ripple(x / width) });
    setRefresh(view, () => {
        setNumber('uStrength', model.strength);
        setNumber('uDrift', model.drift);
        setTripleList('uRipples', model.ripples);
        apply();
    });
    return view;
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

// The curtains hang over the viewer in 3D. For each pixel, the shader looks
// along a line into the sky, and stops at a number of heights. At each one, it
// asks how close that spot is to the foot of a curtain, seen from above. The
// feet are where a wavy field of numbers crosses 0, so they're long lines that
// bend and fold.
const FRAGMENT = `
const float SHORE = 0.74;
const int STEPS = 22;

float pick(vec2 cell) {
    return fract(sin(dot(cell, vec2(127.1, 311.7))) * 43758.5453);
}

float noise(vec2 at) {
    vec2 cell = floor(at);
    vec2 part = at - cell;
    part = part * part * (3.0 - 2.0 * part);
    return mix(mix(pick(cell), pick(cell + vec2(1.0, 0.0)), part.x), mix(pick(cell + vec2(0.0, 1.0)), pick(cell + vec2(1.0, 1.0)), part.x), part.y);
}

// How far the ripples push the curtains away from the viewer, at a place across the picture
float findBend(float across) {
    float bend = 0.0;
    for (int i = 0; i < ${RIPPLE_COUNT}; i++) {
        vec3 ripple = uRipples[i];
        float away = abs(across - ripple.x) - 0.16 * ripple.y;
        bend += 0.5 * exp(-0.35 * ripple.y) * exp(-260.0 * away * away) * step(ripple.y, 19.0);
    }
    return bend;
}

// How bright the curtains are at a spot, seen from above
float findCurtain(vec2 spot, float bend) {
    vec2 bent = spot + vec2(0.0, bend);
    bent += 1.5 * vec2(noise(spot * 0.31 + vec2(0.05 * uDrift, 3.0)), noise(spot * 0.27 + vec2(7.0, 0.06 * uDrift))) - 0.75;
    float field = sin(1.25 * bent.y + 2.6 * noise(vec2(bent.x * 0.42 + 0.07 * uDrift, 0.3 * bent.y)) + 0.05 * uDrift);
    float foot = exp(-46.0 * field * field) + 0.10 * exp(-5.0 * field * field);
    if (foot < 0.01) return 0.0;
    // Rays, which come and go along it, and long stretches that are dimmer
    float rays = 0.45 + 0.85 * noise(vec2(bent.x * 6.5 + 0.35 * uDrift, 1.0)) * noise(vec2(bent.x * 17.0 - 0.5 * uDrift, 5.0)) * 1.6;
    return foot * rays * smoothstep(0.15, 0.75, noise(vec2(spot.x * 0.22 - 0.04 * uDrift, spot.y * 0.20 + 11.0)) + 0.25 * uStrength);
}

vec3 findSky(vec2 at, float seed) {
    float up = SHORE - at.y;
    vec3 colour = mix(vec3(0.016, 0.040, 0.075), vec3(0.004, 0.008, 0.030), smoothstep(0.0, 0.6, up));
    vec2 starAt = vec2(at.x * uShape, at.y) * 70.0;
    float star = pick(floor(starAt));
    if (star > 0.975) colour += vec3(0.75, 0.82, 1.0) * smoothstep(0.30, 0.04, length(fract(starAt) - 0.2 - 0.6 * vec2(pick(floor(starAt) + 3.0), pick(floor(starAt) + 9.0)))) * (star - 0.97) * 26.0;
    vec3 look = normalize(vec3((at.x - 0.5) * uShape * 1.5, up * 2.1 + 0.12, 1.0));
    vec3 light = vec3(0.0);
    float bend = findBend(at.x);
    for (int i = 0; i < STEPS; i++) {
        float height = (float(i) + seed) / float(STEPS);
        // Closer steps near the foot, where it's brightest
        height *= mix(0.35, 1.0, height);
        float away = (1.0 + 1.9 * height) / look.y;
        vec2 spot = look.xz * away;
        float bright = findCurtain(spot, bend) * exp(-0.055 * away);
        vec3 own = mix(vec3(0.10, 1.0, 0.45), vec3(0.16, 0.50, 0.75), smoothstep(0.12, 0.45, height));
        own = mix(own, vec3(0.62, 0.13, 0.50), smoothstep(0.35, 0.85, height));
        own += vec3(0.85, 0.05, 0.42) * 0.55 * smoothstep(0.05, 0.0, height) * uStrength;
        light += own * bright * exp(-2.5 * height) * smoothstep(0.0, 0.035, height);
    }
    light *= 14.0 * uStrength / float(STEPS) * smoothstep(0.0, 0.10, up);
    // A dim green haze along the horizon, from the lights that are too far off to see
    light += vec3(0.03, 0.16, 0.10) * uStrength * exp(-9.0 * up);
    return colour + light / (1.0 + 0.35 * light);
}

vec3 paint(vec2 at) {
    float seed = pick(floor(at * 1900.0));
    float across = at.x * uShape;
    bool isLake = at.y > SHORE;
    vec2 seen = at;
    float depth = at.y - SHORE;
    if (isLake) seen = vec2(at.x + 0.006 * (noise(vec2(across * 5.0, at.y * 60.0)) - 0.5), SHORE - depth * 1.5 - 0.006 * noise(vec2(across * 30.0, at.y * 130.0)));
    // Hills, and fir trees along the shore
    float up = SHORE - seen.y;
    float hill = 0.045 + 0.085 * noise(vec2(across * 1.7, 2.0)) + 0.012 * noise(vec2(across * 9.0, 4.0));
    vec3 colour = vec3(0.0);
    // The sky takes the most work, so it's worked out only where it shows
    if (up >= hill) colour = findSky(seen, seed);
    else colour = mix(vec3(0.012, 0.030, 0.042), vec3(0.03, 0.10, 0.085), uStrength * 0.35) * (0.6 + 0.4 * up / hill);
    float cell = floor(across * 34.0);
    float tree = 0.0;
    for (float i = -1.0; i <= 1.0; i++) {
        float one = cell + i;
        float tall = 0.030 + 0.060 * pick(vec2(one, 6.0)) * (0.35 + noise(vec2(one * 0.13, 8.0)));
        float side = abs(across * 34.0 - one - 0.5 - 0.5 * (pick(vec2(one, 2.0)) - 0.5)) / 34.0;
        float part = 1.0 - up / tall;
        float wide = 0.26 * tall * part * (0.72 + 0.28 * fract(part * 6.0));
        if (part > 0.0 && side < wide) tree = 1.0;
    }
    if (tree > 0.5) colour = vec3(0.004, 0.010, 0.014);
    if (isLake) {
        // Ice, with snow blown across it
        float snow = smoothstep(0.52, 0.80, noise(vec2(across * 3.0, depth * 26.0)) * 0.7 + 0.3 * noise(vec2(across * 14.0, depth * 90.0)));
        vec3 white = vec3(0.022, 0.050, 0.062) + vec3(0.03, 0.17, 0.11) * uStrength;
        colour = mix(colour * 0.55 + vec3(0.004, 0.010, 0.014), white, snow * smoothstep(0.0, 0.10, depth) * 0.75);
    }
    return colour;
}
`;
