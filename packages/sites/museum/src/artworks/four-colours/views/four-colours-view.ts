import { Container } from 'pixi.js';
import { listenToPointer } from '@mvtjs/game-kit/input/pixi';
import { setRefresh, setUpdate } from '@mvtjs/pixi';
import { createShaderPicture } from '../../shared';
import { type FourColoursModel, SITES_ACROSS, WAVES } from '../models';

// ---------------------------------------------------------------------------
// Bindings
// ---------------------------------------------------------------------------

export interface FourColoursViewBindings {
    /** A fixed value. The view reads nearly all of it, and a touch changes a country's colour. */
    readonly model: FourColoursModel;
    readonly width: number;
    readonly height: number;
}

// ---------------------------------------------------------------------------
// View
// ---------------------------------------------------------------------------

/** Draws the map as an old atlas would, with a wash of colour that is darkest along the borders. */
export function FourColoursView({ model, width, height }: FourColoursViewBindings): Container {
    const cells = new Uint8Array(SITE_COUNT * 4);
    const picture = createShaderPicture({
        name: 'four-colours', width, height, tripleLists: { uSites: SITE_COUNT }, grid: { columns: SITE_COUNT, rows: 1, cells }, fragment: createFragment(),
    });
    const view = new Container({ children: [picture.view] });
    view.cursor = 'pointer';
    listenToPointer({
        target: view,
        onPressed: (x, y) => { model.changeColour(model.island.findCountryAt(x / width, y / height)); },
    });
    // Presentation state: the colour that each country had before, the one it has, and how far it has changed, from 0 to 1
    const before = new Uint8Array(SITE_COUNT);
    const shown = new Uint8Array(SITE_COUNT);
    const washes = new Float32Array(SITE_COUNT);
    noticeChanges();
    washes.fill(1);
    let drawnMap = -1;
    setUpdate(view, (deltaMs) => {
        noticeChanges();
        for (let i = 0; i < washes.length; i++) washes[i] = Math.min(1, washes[i] + deltaMs / WASH_MS);
    });
    setRefresh(view, () => {
        if (model.mapNumber !== drawnMap) {
            drawnMap = model.mapNumber;
            picture.setTripleList('uSites', model.island.sites);
            picture.apply();
        }
        for (let i = 0; i < SITE_COUNT; i++) {
            cells[i * 4] = shown[i];
            cells[i * 4 + 1] = before[i];
            cells[i * 4 + 2] = washes[i] * 255;
        }
        picture.resendGrid();
    });
    return view;

    function noticeChanges(): void {
        const { colours } = model;
        for (let i = 0; i < colours.length; i++) {
            if (colours[i] === shown[i]) continue;
            before[i] = shown[i];
            shown[i] = colours[i];
            washes[i] = 0;
        }
    }
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

const SITE_COUNT = SITES_ACROSS * SITES_ACROSS;
const WASH_MS = 260;

function createFragment(): string {
    const [pushX, pushY] = [WAVES.slice(0, 3), WAVES.slice(3)].map((waves) => (
        waves.map(([push, across, down, start]) => `${push.toFixed(4)} * sin(${across.toFixed(1)} * at.x + ${down.toFixed(1)} * at.y + ${start.toFixed(1)})`).join(' + ')
    ));
    return `
const int SITES = ${SITE_COUNT};

float speck(vec2 cell) {
    return fract(sin(dot(cell, vec2(127.1, 311.7))) * 43758.5453);
}

float cloud(vec2 at) {
    vec2 cell = floor(at);
    vec2 part = fract(at);
    part = part * part * (3.0 - 2.0 * part);
    return mix(mix(speck(cell), speck(cell + vec2(1.0, 0.0)), part.x), mix(speck(cell + vec2(0.0, 1.0)), speck(cell + 1.0), part.x), part.y);
}

const vec3 PAPER = vec3(0.955, 0.925, 0.85);
const vec3 INK = vec3(0.24, 0.17, 0.14);

vec3 wash(float number) {
    if (number < 0.5) return PAPER;
    if (number < 1.5) return vec3(0.90, 0.52, 0.42);
    if (number < 2.5) return vec3(0.95, 0.78, 0.40);
    if (number < 3.5) return vec3(0.52, 0.69, 0.50);
    if (number < 4.5) return vec3(0.42, 0.58, 0.74);
    return vec3(0.66, 0.50, 0.70);
}

vec3 paint(vec2 at) {
    vec2 place = at + vec2(${pushX}, ${pushY});
    float least = 9.0;
    vec3 mine = vec3(0.0);
    for (int i = 0; i < SITES; i++) {
        vec2 to = uSites[i].xy - place;
        float distance_ = dot(to, to);
        if (distance_ < least) {
            least = distance_;
            mine = uSites[i];
        }
    }
    // How far it is to the nearest border, and to the nearest coast
    float border = 9.0;
    float coast = 9.0;
    for (int i = 0; i < SITES; i++) {
        if (abs(uSites[i].z - mine.z) < 0.5) continue;
        vec2 to = uSites[i].xy - place;
        float away = 0.5 * (dot(to, to) - least) / length(uSites[i].xy - mine.xy);
        border = min(border, away);
        if (min(uSites[i].z, mine.z) < 0.0) coast = min(coast, away);
    }
    float paper = 0.94 + 0.05 * cloud(at * 9.0) + 0.05 * cloud(at * vec2(160.0, 150.0));
    float pixel = fwidth(at.x);
    if (mine.z < 0.0) {
        // Lines that follow the coast, farther and farther apart, and fade out at sea
        float ring = sqrt(max(coast, 0.0)) * 26.0;
        float line = 1.0 - smoothstep(0.10, 0.22, abs(fract(ring) - 0.5));
        vec3 sea = mix(vec3(0.74, 0.83, 0.82), vec3(0.86, 0.88, 0.82), smoothstep(0.0, 0.10, coast));
        sea = mix(sea, vec3(0.36, 0.52, 0.56), 0.42 * line * smoothstep(0.085, 0.0, coast));
        return mix(INK, sea * paper, smoothstep(0.0012, 0.0012 + 1.5 * pixel, coast));
    }
    vec4 facts = floor(texelFetch(uGrid, ivec2(int(mine.z + 0.5), 0), 0) * 255.0 + 0.5);
    // The new colour soaks in from the borders
    float soaked = smoothstep(0.0, 0.35, facts.b / 255.0 * 1.35 - clamp(border * 22.0, 0.0, 1.0));
    vec3 colour = mix(wash(facts.g), wash(facts.r), soaked);
    float number = mix(facts.g, facts.r, soaked);
    float strength = number < 0.5 ? 0.0 : 1.0;
    float pool = cloud(at * 14.0 + mine.z);
    colour = mix(colour, colour * colour, strength * (0.16 + 0.55 * smoothstep(0.014, 0.0, border) + 0.25 * pool));
    colour *= paper;
    float isCoast = step(coast, border + 0.0001);
    float width_ = mix(0.0011, 0.0024, isCoast);
    return mix(INK, colour, smoothstep(width_, width_ + 1.5 * pixel, border));
}
`;
}
