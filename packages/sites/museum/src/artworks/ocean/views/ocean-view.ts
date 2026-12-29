import type { Container } from 'pixi.js';
import { listenToPointer } from '@mvtjs/game-kit/input/pixi';
import { setRefresh } from '@mvtjs/pixi';
import { createShaderPicture, DAYLIGHT_SHADER, NOISE_SHADER } from '../../shared';
import { type OceanModel, STRONGEST_WIND, WAVE_COUNT } from '../models';

// ---------------------------------------------------------------------------
// Bindings
// ---------------------------------------------------------------------------

export interface OceanViewBindings {
    /** A fixed value. The view reads nearly all of it, and a drag moves the sun. */
    readonly model: OceanModel;
    readonly width: number;
    readonly height: number;
}

// ---------------------------------------------------------------------------
// View
// ---------------------------------------------------------------------------

/** Draws the sea to the horizon, with a shader that adds up every wave for every pixel. */
export function OceanView({ model, width, height }: OceanViewBindings): Container {
    const picture = createShaderPicture({
        name: 'ocean', width, height, numbers: ['uShape', 'uEyeHeight', 'uSeconds', 'uWindy'], triples: ['uSun'],
        tripleLists: { uWaves: WAVE_COUNT, uSizes: WAVE_COUNT }, fragment: NOISE_SHADER + DAYLIGHT_SHADER + FRAGMENT,
    });
    const { view, setNumber, setTriple, setTripleList, apply } = picture;
    setNumber('uShape', width / height);
    view.cursor = 'pointer';
    const moveSun = (x: number, y: number): void => {
        const right = (x / width - 0.5) * (width / height) * VIEW_HEIGHT;
        model.placeSun(Math.atan(right), Math.atan((HORIZON - y / height) * VIEW_HEIGHT));
    };
    listenToPointer({ target: view, onPressed: moveSun, onMoved: moveSun });
    setRefresh(view, () => {
        setNumber('uEyeHeight', model.eyeHeight);
        setNumber('uSeconds', model.seconds);
        setNumber('uWindy', model.wind / STRONGEST_WIND);
        setTriple('uSun', model.sun);
        setTripleList('uWaves', model.waves);
        setTripleList('uSizes', model.sizes);
        apply();
    });
    return view;
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** How much the picture takes in from top to bottom, for something 1 unit away, and how far down it the horizon is. */
const VIEW_HEIGHT = 0.86;
const HORIZON = 0.46;

const FRAGMENT = `
const int WAVES = ${WAVE_COUNT};
const float SEA_FAR = 900.0;

// The height of the sea at a place, from its longer waves, which are the ones that hide each other
float findSea(vec2 at) {
    float sum = 0.0;
    for (int i = 0; i < 13; i++) sum += uSizes[i].x * sin(dot(uWaves[i].xy, at) + uWaves[i].z);
    return sum;
}

// The slope of the sea. Waves too fine to see from here are left out, and add to how rough it is instead
vec2 findSlope(vec2 at, float far, out float rough, out float crest) {
    vec2 slope = vec2(0.0);
    rough = 0.0;
    crest = 0.0;
    float pixel = far * far * 0.0011 / uEyeHeight;
    for (int i = 0; i < WAVES; i++) {
        vec2 way = uWaves[i].xy;
        float seen = 1.0 - smoothstep(0.25, 1.1, length(way) * pixel);
        float turn = dot(way, at) + uWaves[i].z;
        slope += way * uSizes[i].x * cos(turn) * seen;
        crest += uSizes[i].y * sin(turn) * seen;
        rough += uSizes[i].y * uSizes[i].y * (1.0 - seen);
    }
    // The finest ripples, which come and go with the gusts
    float fine = 1.0 - smoothstep(6.0, 60.0, far);
    vec2 a = at * 2.7 + vec2(1.3, -1.9) * uSeconds;
    slope += fine * (0.03 + 0.16 * uWindy) * (vec2(noise(a), noise(a.yx + 17.0)) - 0.5) * 1.4;
    slope += fine * (0.02 + 0.12 * uWindy) * (vec2(noise(a * 2.9), noise(a.yx * 2.9 + 5.0)) - 0.5) * 1.4;
    rough += 0.0012 + 0.006 * uWindy;
    return slope;
}

vec3 findSky(vec3 way) {
    vec3 colour = findAir(way);
    if (way.y > 0.005) {
        // Long thin clouds, lit from below when the sun is low
        vec2 at = way.xz / (way.y + 0.07) * vec2(0.55, 1.5) + vec2(0.012, 0.004) * uSeconds;
        float thick = smoothstep(0.44, 0.78, layers(at) + 0.12 * uWindy) * smoothstep(0.005, 0.10, way.y);
        float toSun = max(dot(way, uSun), 0.0);
        vec3 lit = skylight * 1.1 + sunlight * (0.05 + 0.13 * pow(toSun, 3.0) + 0.45 * pow(toSun, 24.0) * (1.0 - thick));
        colour = mix(colour, lit, 0.85 * thick);
        colour += (1.0 - 0.9 * thick) * sunlight * 9.0 * smoothstep(0.99930, 0.99955, dot(way, uSun));
    }
    return colour;
}

vec3 paint(vec2 screen) {
    readDaylight();
    vec3 way = normalize(vec3((screen.x - 0.5) * uShape * ${VIEW_HEIGHT.toFixed(2)}, (${HORIZON.toFixed(2)} - screen.y) * ${VIEW_HEIGHT.toFixed(2)}, 1.0));
    vec3 eye = vec3(0.0, uEyeHeight, 0.0);
    float tallest = 0.0;
    for (int i = 0; i < 13; i++) tallest += uSizes[i].x;
    tallest *= 0.62;
    if (way.y > 0.0 && eye.y > tallest) return showLight(findSky(way));

    // The sea lies between two levels. The line to it is followed from the top one to the bottom one
    float from = max(0.0, (eye.y - tallest) / max(-way.y, 1e-4));
    float to = way.y < 0.0 ? min(SEA_FAR, (eye.y + tallest) / -way.y) : SEA_FAR;
    float far = to;
    bool isSea = false;
    if (from < SEA_FAR) {
        float last = from;
        float lastGap = 1.0;
        for (int i = 1; i <= 26; i++) {
            float share = float(i) / 26.0;
            float t = mix(from, to, share * share);
            vec3 at = eye + way * t;
            float gap = at.y - findSea(at.xz);
            if (gap < 0.0) {
                far = mix(last, t, lastGap / (lastGap - gap));
                isSea = true;
                break;
            }
            last = t;
            lastGap = gap;
        }
    }
    if (!isSea && way.y >= 0.0) return showLight(findSky(way));

    vec3 at = eye + way * far;
    float rough;
    float crest;
    vec2 slope = findSlope(at.xz, far, rough, crest);
    vec3 normal = normalize(vec3(-slope.x, 1.0, -slope.y));
    // The back of a wave can't be seen, so a slope that leans away is brought round to its edge
    float facing = max(dot(normal, -way), 0.03);
    vec3 back = reflect(way, normal);
    back.y = abs(back.y);
    float glance = 0.02 + 0.98 * pow(1.0 - facing, 5.0) / (1.0 + 22.0 * rough);
    vec3 seen = findAir(normalize(back + vec3(0.0, 1.6 * sqrt(rough), 0.0)));
    seen = mix(seen, skylight, 0.25 * layers(back.xz / (back.y + 0.2) + 3.0));
    // The path of light under the sun, made of every wave that leans the right way
    vec3 halfway = normalize(uSun - way);
    float width = 0.0009 + 1.5 * rough;
    vec3 off = halfway - normal * dot(halfway, normal);
    float glitter = exp(-dot(off, off) / width) / width * 0.010;
    vec3 colour = mix(vec3(0.004, 0.018, 0.028) * (0.4 + 2.2 * (skylight + 0.2 * sunlight * max(uSun.y, 0.0))), seen, glance);
    // The sun shines through the thin top of a wave, and turns it green
    float thin = smoothstep(0.05, 0.75, crest) * pow(max(dot(way, uSun), 0.0), 3.0) + 0.25 * smoothstep(0.1, 0.8, crest);
    colour += vec3(0.008, 0.050, 0.042) * thin * (sunlight * 0.55 + skylight);
    colour += sunlight * min(glitter, 9.0) * (0.10 + 0.90 * glance) * smoothstep(-0.03, 0.03, uSun.y);
    // Where waves pile up too steeply, they break
    float torn = layers(at.xz * 0.9 + 0.25 * uSeconds) + 0.5 * noise(at.xz * 5.0 - 0.5 * uSeconds);
    float foam = smoothstep(0.52, 1.0, crest + 0.65 * (torn - 0.65) + 0.10 * uWindy) * smoothstep(0.18, 0.6, uWindy) * (1.0 - smoothstep(120.0, 500.0, far));
    colour = mix(colour, (skylight * 1.6 + sunlight * 0.35 * max(uSun.y + 0.25, 0.0)) * (0.7 + 0.5 * torn), 0.85 * foam);
    // Far off, the sea sinks into the air
    vec3 level = normalize(vec3(way.x, 0.012, way.z));
    colour = mix(colour, findAir(level), 1.0 - exp(-far * (0.0011 + 0.0016 * uWindy)));
    return showLight(colour) + (hash(ivec2(gl_FragCoord.xy)) - 0.5) / 255.0;
}
`;
