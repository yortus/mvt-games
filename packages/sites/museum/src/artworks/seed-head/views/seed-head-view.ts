import { Container, Text } from 'pixi.js';
import { setRefresh } from '@mvtjs/pixi';
import { createLinesPicture, createShaderPicture } from '../../shared';
import { SEED_COUNT, type SeedHeadModel } from '../models';

// ---------------------------------------------------------------------------
// Bindings
// ---------------------------------------------------------------------------

export interface SeedHeadViewBindings {
    readonly model: Pick<SeedHeadModel, 'angle' | 'spiralCount' | 'nextSeed' | 'seedsPassed'>;
    readonly width: number;
    readonly height: number;
}

// ---------------------------------------------------------------------------
// View
// ---------------------------------------------------------------------------

/** Draws the seed head from above, with a ring of petals behind it, and the angle beneath. */
export function SeedHeadView({ model, width, height }: SeedHeadViewBindings): Container {
    const size = Math.min(width, height);
    const ground = createShaderPicture({ name: 'seed-head-ground', width, height, fragment: GROUND });
    const seeds = createLinesPicture({
        name: 'seed-head',
        lineCount: 2 * PETAL_COUNT + SEED_COUNT,
        hasRoundEnds: true,
        numbers: ['uAngle', 'uNextSeed', 'uSeedsPassed', 'uSpirals', 'uReach'],
        pairs: ['uMiddle'],
        place: PLACE_LINE,
    });
    seeds.setNumber('uReach', size * 0.3);
    seeds.setPair('uMiddle', width / 2, height * 0.465);
    const caption = new Text({
        text: '', x: width / 2, y: height * 0.957, anchor: 0.5, resolution: 2,
        style: { fontFamily: 'Georgia, serif', fontSize: size * 0.034, fill: 0xf4e6c4 },
    });
    const view = new Container({ children: [ground.view, seeds.view, caption] });
    let shownAngle = -1;
    setRefresh(view, () => {
        const { angle, spiralCount, nextSeed, seedsPassed } = model;
        seeds.setNumber('uAngle', (angle * Math.PI) / 180);
        seeds.setNumber('uNextSeed', nextSeed);
        seeds.setNumber('uSeedsPassed', seedsPassed);
        seeds.setNumber('uSpirals', spiralCount);
        seeds.apply();
        const hundredths = Math.round(angle * 100);
        if (hundredths === shownAngle) return;
        shownAngle = hundredths;
        caption.text = `${(hundredths / 100).toFixed(2)}°`;
    });
    return view;
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** Two rounds of petals, one behind the other. Each petal is two lines: one that widens, and one that narrows to its tip. */
const PETAL_COUNT = 68;

const GROUND = `
vec3 paint(vec2 at) {
    float reach = length(at - vec2(0.5, 0.465));
    vec3 colour = mix(vec3(0.13, 0.25, 0.27), vec3(0.03, 0.07, 0.10), smoothstep(0.1, 0.75, reach));
    // The flower's soft shadow
    return colour * (1.0 - 0.45 * smoothstep(0.52, 0.36, length(at - vec2(0.51, 0.485))));
}
`;

const PLACE_LINE = `
const float PETALS = ${PETAL_COUNT}.0;
const float SEEDS = ${SEED_COUNT}.0;

void placeLine(float line, float end, out vec2 from, out vec2 to, out float width, out vec4 colour) {
    if (line < 2.0 * PETALS) {
        // The petals keep to an even ring, whatever the seeds do
        float petal = floor(line / 2.0);
        // The tip first, so that the wide part covers its round end
        float isTip = 1.0 - mod(line, 2.0);
        float isFront = step(PETALS / 2.0, petal);
        float angle = (petal + 0.5 * isFront) / (PETALS / 2.0) * 6.28318 + 0.05 * sin(petal * 9.0);
        vec2 out_ = vec2(cos(angle), sin(angle));
        float tip = uReach * (1.52 + 0.05 * sin(petal * 5.0) - 0.09 * isFront);
        float widest = uReach * 1.16;
        float along = 0.5 * (isTip + end);
        from = uMiddle + out_ * mix(uReach * 0.8, widest, isTip);
        to = uMiddle + out_ * mix(widest, tip, isTip);
        // The two lines are as wide as each other where they meet
        width = uReach * mix(0.10, 0.19, 1.0 - abs(2.0 * along - 1.0));
        width *= 1.0 - 0.75 * isTip * end;
        vec3 gold = mix(vec3(0.88, 0.40, 0.05), vec3(1.0, 0.80, 0.20), smoothstep(0.1, 0.45, along));
        colour = vec4(gold * (0.70 + 0.24 * isFront + 0.06 * sin(petal * 3.0)), 1.0);
        return;
    }
    // The oldest seeds first, at the edge, so that a newer one lies over them
    float old = SEEDS - 1.0 - (line - 2.0 * PETALS);
    float age = old + uNextSeed;
    float number = uSeedsPassed - old;
    float part = sqrt(age / SEEDS);
    float angle = age * uAngle;
    vec2 out_ = vec2(cos(angle), sin(angle));
    float reach = uReach * part;
    float size = uReach / sqrt(SEEDS) * mix(0.75, 1.62, smoothstep(0.0, 0.35, part)) * smoothstep(0.0, 3.0, age);
    from = uMiddle + out_ * (reach - 0.32 * size);
    to = uMiddle + out_ * (reach + 0.32 * size);
    width = size * 0.95;
    // Green buds in the middle, then open gold ones, then ripe brown seeds
    vec3 bud = mix(vec3(0.42, 0.52, 0.20), vec3(0.93, 0.66, 0.20), smoothstep(0.12, 0.42, part));
    vec3 seed = mix(bud, vec3(0.34, 0.19, 0.12), smoothstep(0.40, 0.66, part));
    seed *= 0.86 + 0.22 * end;
    if (uSpirals > 0.5) {
        // Every seed is a fixed count from the next in its spiral. Three spirals in turn are light, middling and dark
        float spiral = mod(number + 21420.0, uSpirals);
        float shade = mod(spiral, 3.0);
        vec3 light = shade < 0.5 ? vec3(1.0, 0.86, 0.50) : shade < 1.5 ? vec3(0.86, 0.42, 0.18) : vec3(0.36, 0.14, 0.12);
        seed = mix(seed, light * (0.84 + 0.22 * end), 0.78 * smoothstep(0.10, 0.34, part));
    }
    colour = vec4(seed, 1.0);
}
`;
