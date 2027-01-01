import { Container } from 'pixi.js';
import { listenToPointer } from '@mvtjs/game-kit/input/pixi';
import { setRefresh } from '@mvtjs/pixi';
import { createLinesPicture, createShaderPicture } from '../../shared';
import { EVENT_COUNT, FLIGHT_SECONDS, POINTS_PER_TRACK, TRACKS_PER_EVENT, type TracksModel } from '../models';

// ---------------------------------------------------------------------------
// Bindings
// ---------------------------------------------------------------------------

export interface TracksViewBindings {
    /** A fixed value. The view reads nearly all of it, and a touch makes a collision. */
    readonly model: TracksModel;
    readonly width: number;
    readonly height: number;
}

// ---------------------------------------------------------------------------
// View
// ---------------------------------------------------------------------------

/** Draws the chamber with a shader, and the tracks as lines of tiny bubbles, warm for a positive charge and cool for a negative one. */
export function TracksView({ model, width, height }: TracksViewBindings): Container {
    const chamber = createShaderPicture({ name: 'tracks', width, height, numbers: ['uShape'], fragment: FRAGMENT });
    chamber.setNumber('uShape', width / height);
    chamber.apply();
    // Each collision's age and each track's charge, in the lists of triples that a shader can read
    const ages = new Float32Array(EVENT_COUNT * 3);
    const charges = new Float32Array(EVENT_COUNT * TRACKS_PER_EVENT * 3);
    const bubbles = createLinesPicture({
        name: 'tracks-bubbles',
        lineCount: EVENT_COUNT * TRACKS_PER_EVENT * POINTS_PER_TRACK,
        spots: { aPoint: model.points },
        facts: { aTime: model.times },
        isLight: true,
        isSoft: true,
        hasRoundEnds: true,
        numbers: ['uHeight'],
        tripleLists: { uAges: EVENT_COUNT, uCharges: EVENT_COUNT * TRACKS_PER_EVENT },
        place: PLACE_BUBBLE,
    });
    bubbles.setNumber('uHeight', height);
    const view = new Container({ children: [chamber.view, bubbles.view] });
    view.cursor = 'pointer';
    listenToPointer({ target: view, onPressed: (x, y) => model.collide(x / height, y / height) });
    let drawnVersion = -1;
    setRefresh(view, () => {
        for (let i = 0; i < EVENT_COUNT; i++) ages[i * 3] = model.ages[i];
        bubbles.setTripleList('uAges', ages);
        if (model.version !== drawnVersion) {
            drawnVersion = model.version;
            for (let i = 0; i < model.charges.length; i++) charges[i * 3] = model.charges[i];
            bubbles.setTripleList('uCharges', charges);
            bubbles.resend('aPoint');
            bubbles.resend('aTime');
        }
        bubbles.apply();
    });
    return view;
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

const PLACE_BUBBLE = `
float pick(float a) {
    return fract(sin(a * 127.1) * 43758.5453);
}

void placeLine(float line, float end, out vec2 from, out vec2 to, out float width, out vec4 colour) {
    int track = int(line / ${POINTS_PER_TRACK}.0);
    float age = uAges[track / ${TRACKS_PER_EVENT}].x;
    float charge = uCharges[track].x;
    float since = age - aTime * ${FLIGHT_SECONDS.toFixed(2)};
    from = to = vec2(-10.0);
    width = 0.0;
    colour = vec4(0.0);
    if (charge == 0.0 || since < 0.0 || age > 8.9) return;
    float one = pick(line);
    // Bubbles grow, and rise a little as they do
    vec2 shake = (vec2(one, pick(line + 0.5)) - 0.5) * 0.0045;
    from = to = (aPoint + shake - vec2(0.0, 0.0016 * since * one)) * uHeight;
    float grown = 1.0 - exp(-3.0 * since);
    width = (0.0055 + 0.0060 * one * grown + 0.010 * exp(-6.0 * since)) * uHeight;
    vec3 own = charge > 0.0 ? vec3(1.0, 0.80, 0.56) : vec3(0.52, 0.80, 1.0);
    float faded = 1.0 - smoothstep(4.5, 8.9, age);
    colour = vec4(mix(own, vec3(1.0), 0.8 * exp(-5.0 * since)), (0.45 + 0.5 * one + 0.7 * exp(-5.0 * since)) * faded);
}
`;

const FRAGMENT = `
float pick(vec2 cell) {
    return fract(sin(dot(cell, vec2(127.1, 311.7))) * 43758.5453);
}

vec3 paint(vec2 at) {
    vec2 place = (at - 0.5) * vec2(uShape, 1.0);
    vec3 colour = mix(vec3(0.026, 0.044, 0.082), vec3(0.006, 0.010, 0.026), smoothstep(0.05, 0.72, length(place)));
    // Specks in the liquid
    vec2 cells = at * vec2(uShape, 1.0) * 60.0;
    float speck = pick(floor(cells));
    colour += vec3(0.20, 0.28, 0.40) * step(0.965, speck) * smoothstep(0.12, 0.02, length(fract(cells) - 0.2 - 0.6 * vec2(pick(floor(cells) + 2.0), pick(floor(cells) + 6.0)))) * 0.6;
    // The crosses on the window, to measure from
    vec2 grid = place / 0.27;
    vec2 off = abs(fract(grid + 0.5) - 0.5) * 0.27;
    float cross2 = max(step(off.x, 0.0011) * step(off.y, 0.014), step(off.y, 0.0011) * step(off.x, 0.014));
    return colour + vec3(0.16, 0.20, 0.27) * cross2;
}
`;
