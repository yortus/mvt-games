import type { Container } from 'pixi.js';
import { listenToPointer } from '@mvtjs/game-kit/input/pixi';
import { setRefresh } from '@mvtjs/pixi';
import { createShaderPicture } from '../../shared';
import type { InkWashModel } from '../models';

// ---------------------------------------------------------------------------
// Bindings
// ---------------------------------------------------------------------------

export interface InkWashViewBindings {
    /** A fixed value. The view reads nearly all of it, and a drag pulls the scroll along. */
    readonly model: InkWashModel;
    readonly width: number;
    readonly height: number;
}

// ---------------------------------------------------------------------------
// View
// ---------------------------------------------------------------------------

/** Draws the part of the scroll that's unrolled. */
export function InkWashView({ model, width, height }: InkWashViewBindings): Container {
    const { view, setNumber, apply } = createShaderPicture({
        name: 'ink-wash', width, height, fragment: FRAGMENT, numbers: ['uAcross', 'uPlace', 'uProgress', 'uStrength', 'uSeed', 'uMist'],
    });
    view.cursor = 'grab';
    let lastX = 0;
    listenToPointer({
        target: view,
        onPressed: (x) => {
            lastX = x;
            model.isHeld = true;
        },
        onMoved: (x) => {
            model.pull((lastX - x) / height);
            lastX = x;
        },
        onReleased: () => { model.isHeld = false; },
    });
    setNumber('uAcross', width / height);
    setRefresh(view, () => {
        setNumber('uPlace', model.place);
        setNumber('uProgress', model.progress);
        setNumber('uStrength', model.strength);
        setNumber('uSeed', model.seed);
        setNumber('uMist', model.mist);
        apply();
    });
    return view;
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

const FRAGMENT = `
const int RIDGES = 5;

float pick(vec2 cell) {
    return fract(sin(dot(cell, vec2(127.1, 311.7))) * 43758.5453);
}

float noise(vec2 at) {
    vec2 cell = floor(at);
    vec2 part = at - cell;
    part = part * part * (3.0 - 2.0 * part);
    return mix(mix(pick(cell), pick(cell + vec2(1.0, 0.0)), part.x), mix(pick(cell + vec2(0.0, 1.0)), pick(cell + vec2(1.0, 1.0)), part.x), part.y);
}

/** How high up a ridge's top is, as a place from the top of the paper. */
float findRidge(float x, float ridge) {
    float row = uSeed + ridge * 17.3;
    // The far ridges are steep, and the near ones are long and low
    float steep = 1.0 - ridge / 5.0;
    float wide = noise(vec2(x * (1.0 + 0.7 * steep), row));
    float peaks = 1.0 - abs(2.0 * noise(vec2(x * (2.3 + 1.6 * steep) + 7.0, row)) - 1.0);
    float rough = noise(vec2(x * 13.0, row)) * 0.6 + noise(vec2(x * 34.0, row)) * 0.4;
    float high = 0.55 * wide + 0.45 * peaks * peaks;
    return 0.44 + 0.125 * ridge - (0.40 - 0.045 * ridge) * high * (0.35 + 0.65 * wide) - 0.018 * rough;
}

/** 1 inside an edge, and 0 outside it, with a soft change between them. */
float fall(float inside, float outside, float at) {
    return 1.0 - smoothstep(inside, outside, at);
}

/** The ink of a pine, whose foot is at the origin, where 1 is its whole height. */
float findPine(vec2 at, float own) {
    if (at.y < -0.05 || at.y > 1.15 || abs(at.x) > 0.72) return 0.0;
    float bend = (0.10 * sin(at.y * 3.4 + own * 40.0) + 0.16 * (fract(own * 13.0) - 0.5) * at.y);
    float across = at.x - bend;
    float ink = at.y < 0.98 ? 0.85 * fall(0.018, 0.045, abs(across) - 0.022 * (1.0 - at.y)) : 0.0;
    // Flat clouds of needles, on alternate sides, and one on top
    for (int i = 0; i < 6; i++) {
        float level = float(i);
        float side = mod(level + floor(own * 20.0), 2.0) < 0.5 ? 1.0 : -1.0;
        float reach = i == 5 ? 0.0 : (0.27 - 0.030 * level) * (0.65 + 0.7 * fract(own * (7.0 + level)));
        vec2 away = vec2(across - side * reach, at.y - 0.40 - 0.118 * level);
        // Each cloud is round on top, and flat beneath
        away /= vec2(0.31 - 0.032 * level, away.y > 0.0 ? 0.135 : 0.055);
        float ragged = noise(vec2(at.x * 30.0, at.y * 16.0) + own * 90.0);
        ink = max(ink, fall(0.60, 1.10, length(away) + 0.50 * (ragged - 0.45)));
    }
    return ink;
}

vec3 paint(vec2 at) {
    vec2 place = vec2(at.x * uAcross, at.y);
    // Paper, with long fibres in it
    float fibre = noise(vec2(place.x * 9.0, place.y * 160.0)) * 0.5 + noise(vec2(place.x * 150.0, place.y * 14.0)) * 0.5;
    vec3 paper = vec3(0.945, 0.912, 0.840) * (0.965 + 0.05 * fibre);
    float ink = 0.0;
    for (int i = 0; i < RIDGES; i++) {
        float ridge = float(i);
        // Each ridge is swept in from the left, once the one behind it is done
        float sweep = clamp((uProgress * 5.6 - ridge) * 1.5 - at.x, 0.0, 1.0);
        sweep = smoothstep(0.0, 0.28, sweep);
        float moves = 0.30 + 0.175 * ridge;
        float x = place.x + uPlace * moves + ridge * 3.7;
        // Wet ink creeps into the paper a little, so no edge is quite clean
        float creep = 0.006 * (noise(place * 60.0) - 0.5);
        float top = findRidge(x, ridge) + creep;
        float under = place.y - top;
        float soft = 0.0040 - 0.0005 * ridge;
        float isInside = smoothstep(-soft, soft, under) * sweep;
        // The brush was wettest along the top, and the wash thins out into mist
        float deep = (0.21 - 0.012 * ridge) * (1.45 - uMist);
        float wash = exp(-max(under, 0.0) / deep) * (0.72 + 0.40 * noise(vec2(x * 5.0, place.y * 9.0 + ridge)));
        wash += 0.30 * exp(-max(under, 0.0) / 0.012);
        // Strokes of a dry brush down the slopes give the rock its shape
        float folds = noise(vec2(x * 26.0 + under * 24.0, under * 7.0 + ridge * 5.0));
        wash += 0.42 * smoothstep(0.60, 0.80, folds) * exp(-max(under, 0.0) / (0.6 * deep));
        float tone = 0.11 + 0.055 * ridge * (1.0 + 0.62 * ridge);
        // What's behind a ridge is hidden by it, and mist gathers at its foot
        ink = mix(ink, ink * 0.10, isInside) + isInside * tone * wash;
        if (i >= 2) {
            float space = 0.070 + 0.042 * ridge;
            float high = 0.034 + 0.044 * (ridge - 1.0);
            float cell = floor(x / space);
            for (int each = -1; each <= 1; each++) {
                float own = pick(vec2(cell + float(each), ridge + floor(uSeed)));
                // Pines keep to clumps, with bare rock between them
                if (own > 0.95 * noise(vec2((cell + float(each)) * 0.42, ridge * 9.0 + uSeed))) continue;
                float foot = (cell + float(each) + 0.25 + 0.5 * fract(own * 311.0)) * space;
                float size = high * (0.70 + 0.65 * fract(own * 57.0));
                vec2 from = vec2(x - foot, findRidge(foot, ridge) + 0.010 - place.y) / size;
                ink = mix(ink, max(ink, tone * 1.75), findPine(from, own) * sweep * 0.92);
            }
        }
    }
    // Birds, going the same way as the scroll
    float isLate = smoothstep(0.93, 1.0, uProgress);
    for (int i = 0; i < 5; i++) {
        float bird = float(i);
        float x = mod(1.55 + 0.050 * bird + 0.012 * sin(bird * 5.0) - uPlace * 0.16, uAcross + 0.4) - 0.2;
        vec2 away = (place - vec2(x, 0.155 + 0.022 * abs(bird - 1.0) + 0.006 * sin(bird * 3.0))) / 0.017;
        float wing = abs(away.y + 0.55 * abs(away.x) - 0.45 * away.x * away.x) - 0.09 * (1.1 - abs(away.x));
        ink = max(ink, 0.85 * isLate * fall(-0.02, 0.10, wing) * step(abs(away.x), 1.0));
    }
    // The nearest washes are nearly black, and the thinnest are a cool grey
    vec3 colour = paper * exp(-ink * uStrength * vec3(2.05, 1.95, 1.80));
    // The seal, in red, is stamped once the picture is done. It stays put on the paper
    vec2 stamp = (place - vec2(uAcross - 0.115, 0.085)) / 0.036;
    float edge = max(abs(stamp.x), abs(stamp.y));
    float print = fall(0.94, 1.0, edge) * (1.0 - smoothstep(0.66, 0.72, edge) * fall(0.80, 0.86, edge));
    // A sun over two lines of water, cut out of the red
    print *= 1.0 - fall(0.05, 0.10, abs(length(stamp - vec2(0.0, -0.20)) - 0.24));
    print *= 1.0 - fall(0.04, 0.08, abs(abs(stamp.y - 0.36) - 0.11)) * step(abs(stamp.x), 0.50);
    print *= 0.80 + 0.20 * noise(place * 300.0);
    return mix(colour, vec3(0.76, 0.17, 0.11), clamp(print, 0.0, 1.0) * isLate * uStrength * 0.9);
}
`;
