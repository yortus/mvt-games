import { Container } from 'pixi.js';
import { listenToPointer } from '@mvtjs/game-kit/input/pixi';
import { setRefresh } from '@mvtjs/pixi';
import { createLinesPicture, createShaderPicture } from '../../shared';
import { GROUND_LEVEL, type LightningModel, MOST_BRANCHES } from '../models';

// ---------------------------------------------------------------------------
// Bindings
// ---------------------------------------------------------------------------

export interface LightningViewBindings {
    /** A fixed value. The view reads nearly all of it, and a touch brings a bolt down. */
    readonly model: LightningModel;
    readonly width: number;
    readonly height: number;
}

// ---------------------------------------------------------------------------
// View
// ---------------------------------------------------------------------------

/** Draws the clouds, the rain and the plain with a shader, and the bolt as lines of light, with a glow round them. */
export function LightningView({ model, width, height }: LightningViewBindings): Container {
    const storm = createShaderPicture({
        name: 'lightning', width, height, numbers: ['uSeconds', 'uFlash', 'uShape'], pairs: ['uBolt'], fragment: FRAGMENT,
    });
    storm.setNumber('uShape', width / height);
    const layers = [{ size: 0.075, bright: 0.20 }, { size: 0.0085, bright: 1 }].map(({ size, bright }) => {
        const bolt = createLinesPicture({
            name: 'lightning-bolt',
            lineCount: MOST_BRANCHES,
            spots: { aStart: model.starts, aEnd: model.ends },
            facts: { aShare: model.shares },
            isLight: true,
            isSoft: true,
            hasRoundEnds: true,
            numbers: ['uHeight', 'uSize', 'uBright', 'uFlash', 'uIsSearching'],
            place: PLACE_LINE,
        });
        bolt.setNumber('uHeight', height);
        bolt.setNumber('uSize', size);
        bolt.setNumber('uBright', bright);
        return bolt;
    });
    const view = new Container({ children: [storm.view, ...layers.map((bolt) => bolt.view)] });
    view.cursor = 'pointer';
    listenToPointer({ target: view, onPressed: (x) => model.strike(x / height) });
    let drawnVersion = -1;
    setRefresh(view, () => {
        const { version, count, flash, seconds, cloudX, ends, isSearching } = model;
        storm.setNumber('uSeconds', seconds);
        storm.setNumber('uFlash', flash);
        storm.setPair('uBolt', cloudX, count === 0 ? cloudX : ends[count * 2 - 2]);
        storm.apply();
        for (let i = 0; i < layers.length; i++) {
            const bolt = layers[i];
            bolt.setNumber('uFlash', flash);
            bolt.setNumber('uIsSearching', isSearching ? 1 : 0);
            bolt.apply();
            if (version === drawnVersion) continue;
            bolt.showLines(count);
            bolt.resend('aStart');
            bolt.resend('aEnd');
            bolt.resend('aShare');
        }
        drawnVersion = version;
    });
    return view;
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

const PLACE_LINE = `
void placeLine(float line, float end, out vec2 from, out vec2 to, out float width, out vec4 colour) {
    from = aStart * uHeight;
    to = aEnd * uHeight;
    float light = uIsSearching > 0.5 ? 0.42 * aShare : pow(aShare, 1.3) * uFlash;
    width = uSize * uHeight * (0.45 + 0.75 * aShare) * (uIsSearching > 0.5 ? 0.6 : 0.75 + 0.5 * uFlash);
    colour = vec4(mix(vec3(0.55, 0.50, 1.0), vec3(0.95, 0.96, 1.0), aShare * uFlash), min(1.0, 1.6 * light) * uBright);
}
`;

const FRAGMENT = `
const float GROUND = ${GROUND_LEVEL.toFixed(3)};

float pick(vec2 cell) {
    return fract(sin(dot(cell, vec2(127.1, 311.7))) * 43758.5453);
}

float noise(vec2 at) {
    vec2 cell = floor(at);
    vec2 part = at - cell;
    part = part * part * (3.0 - 2.0 * part);
    return mix(mix(pick(cell), pick(cell + vec2(1.0, 0.0)), part.x), mix(pick(cell + vec2(0.0, 1.0)), pick(cell + vec2(1.0, 1.0)), part.x), part.y);
}

float heap(vec2 at) {
    float sum = 0.0;
    float size = 0.5;
    for (int i = 0; i < 5; i++) {
        sum += size * noise(at);
        at = mat2(1.6, 1.2, -1.2, 1.6) * at + 3.1;
        size *= 0.5;
    }
    return sum;
}

vec3 paint(vec2 at) {
    vec2 place = vec2(at.x * uShape, at.y);
    float glowSky = uFlash;
    // The air under the cloud, paler toward the horizon
    vec3 colour = mix(vec3(0.030, 0.033, 0.070), vec3(0.120, 0.110, 0.160), smoothstep(0.2, GROUND, at.y));
    float toBolt = abs(place.x - mix(uBolt.x, uBolt.y, clamp((at.y - 0.17) / (GROUND - 0.17), 0.0, 1.0)));
    colour += vec3(0.34, 0.36, 0.62) * glowSky * (0.10 + 0.42 * exp(-7.0 * toBolt));
    // Clouds, heaped up, with a lumpy underside
    vec2 drift = vec2(0.012 * uSeconds, 0.0);
    float lumps = heap(vec2(place.x * 4.5, at.y * 9.0) + drift * 4.0);
    float under = 0.20 + 0.11 * lumps + 0.03 * noise(vec2(place.x * 9.0, 2.0) + drift * 9.0);
    float cloud = smoothstep(under + 0.035, under - 0.05, at.y);
    float folds = heap(vec2(place.x * 7.0, at.y * 13.0) + drift * 7.0 + 2.0 * lumps);
    vec3 grey = mix(vec3(0.024, 0.026, 0.050), vec3(0.120, 0.120, 0.180), folds);
    float inside = exp(-9.0 * length((place - vec2(uBolt.x, 0.12)) * vec2(1.0, 1.7)));
    grey += (vec3(0.42, 0.44, 0.80) * folds * folds * (0.35 + 2.6 * inside) + vec3(0.5, 0.5, 0.7) * inside * 0.25) * glowSky;
    colour = mix(colour, grey, cloud);
    // Now and then, a flicker deep in the cloud, too soft to call a flash
    float far = sin(uSeconds * 0.7) * sin(uSeconds * 0.43 + 1.0);
    colour += vec3(0.05, 0.045, 0.10) * cloud * folds * smoothstep(0.3, 1.0, far) * exp(-6.0 * abs(place.x - uShape * (0.5 + 0.4 * sin(uSeconds * 0.13))));
    // Curtains of rain, far off
    float rain = noise(vec2(place.x * 7.0 + 1.4 * at.y + 0.04 * uSeconds, 4.0));
    colour = mix(colour, colour * 0.70 + vec3(0.02, 0.02, 0.032), smoothstep(0.55, 0.85, rain) * smoothstep(0.2, 0.4, at.y) * step(at.y, GROUND) * 0.8);
    // Hills along the horizon
    float hill = GROUND - 0.012 - 0.030 * noise(vec2(place.x * 5.0, 7.0));
    if (at.y > hill) colour = vec3(0.012, 0.013, 0.024) + vec3(0.05, 0.05, 0.10) * glowSky;
    if (at.y > GROUND) {
        // Wet grass, which shines toward the bolt
        float depth = (at.y - GROUND) / (1.0 - GROUND);
        float grass = noise(vec2(place.x * mix(160.0, 60.0, depth), at.y * mix(420.0, 150.0, depth)));
        float shine = exp(-abs(place.x - uBolt.y) * mix(16.0, 7.0, depth));
        colour = vec3(0.014, 0.018, 0.022) * (0.5 + grass) + vec3(0.30, 0.33, 0.52) * glowSky * (0.10 + 0.8 * shine * (1.0 - 0.6 * depth)) * (0.25 + 1.1 * grass * grass);
    }
    // A tree on its own, which has been lucky so far
    vec2 tree = (place - vec2(uShape * 0.76, GROUND + 0.022)) / 0.075;
    float trunk = step(abs(tree.x + 0.05 * tree.y), 0.045) * step(-0.75, tree.y) * step(tree.y, 0.0);
    float crown = 0.0;
    crown = max(crown, step(length((tree - vec2(0.0, -1.0)) * vec2(1.0, 1.25)), 0.50 + 0.10 * noise(tree * 9.0)));
    crown = max(crown, step(length((tree - vec2(-0.34, -0.78)) * vec2(1.0, 1.2)), 0.30 + 0.10 * noise(tree * 11.0)));
    crown = max(crown, step(length((tree - vec2(0.36, -0.82)) * vec2(1.0, 1.2)), 0.30 + 0.10 * noise(tree * 10.0)));
    colour = mix(colour, vec3(0.006, 0.008, 0.012), max(trunk, crown));
    // Rain close by, which only the flash shows
    vec2 drop = vec2(place.x * 60.0 + 9.0 * at.y, at.y * 5.0 - uSeconds * 9.0);
    float fall = step(0.93, pick(vec2(floor(drop.x), floor(drop.y + 7.0 * pick(vec2(floor(drop.x), 1.0)))))) * smoothstep(0.5, 0.0, abs(fract(drop.x) - 0.5) * 3.0);
    colour += vec3(0.10, 0.11, 0.16) * fall * (0.10 + glowSky);
    return colour;
}
`;
