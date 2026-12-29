import { Container } from 'pixi.js';
import { listenToPointer } from '@mvtjs/game-kit/input/pixi';
import { setRefresh } from '@mvtjs/pixi';
import { createShaderPicture } from '../../shared';
import { MAX_BUBBLES, type SoapFilmModel } from '../models';

// ---------------------------------------------------------------------------
// Bindings
// ---------------------------------------------------------------------------

export interface SoapFilmViewBindings {
    /** A press pops the bubble under it. */
    readonly model: Pick<SoapFilmModel, 'bubbles' | 'flowSeconds' | 'popAt'>;
    readonly width: number;
    readonly height: number;
}

// ---------------------------------------------------------------------------
// View
// ---------------------------------------------------------------------------

/** Draws the foam with a shader, which finds the bubble that each pixel belongs to. The colours are those of light in a film that's thinner in some places than others. */
export function SoapFilmView({ model, width, height }: SoapFilmViewBindings): Container {
    const picture = createShaderPicture({
        name: 'soap-film', width, height, numbers: ['uFlow', 'uPixel'], pairs: ['uSheet'], tripleLists: { uBubbles: MAX_BUBBLES }, fragment: FRAGMENT,
    });
    picture.setPair('uSheet', width / height, 1);
    picture.setNumber('uPixel', 1 / height);
    const view = new Container({ children: [picture.view] });
    view.cursor = 'pointer';
    listenToPointer({ target: view, onPressed: (x, y) => model.popAt(x / height, y / height) });
    setRefresh(view, () => {
        picture.setTripleList('uBubbles', model.bubbles);
        picture.setNumber('uFlow', model.flowSeconds);
        picture.apply();
    });
    return view;
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

const FRAGMENT = `
const int COUNT = ${MAX_BUBBLES};

vec3 paint(vec2 at) {
    vec2 place = at * uSheet;
    vec3 own = vec3(0.0);
    float lowest = 1e9;
    float number = 0.0;
    for (int i = 0; i < COUNT; i++) {
        vec2 away = place - uBubbles[i].xy;
        float by = dot(away, away) - uBubbles[i].z;
        if (by >= lowest) continue;
        lowest = by;
        own = uBubbles[i];
        number = float(i);
    }
    // How far it is to the bubble's border. Borders close by are blended, which rounds its corners, as real ones are
    float blend = 0.0;
    vec2 slope = vec2(0.0);
    const float SHARPNESS = 75.0;
    for (int i = 0; i < COUNT; i++) {
        vec2 between = uBubbles[i].xy - own.xy;
        float gap = length(between);
        if (gap < 1e-5) continue;
        vec2 away = place - uBubbles[i].xy;
        float toBorder = (dot(away, away) - uBubbles[i].z - lowest) / (2.0 * gap);
        float share = exp(-SHARPNESS * toBorder);
        blend += share;
        slope += share * between / gap;
    }
    // The edge of the sheet is a border too
    vec4 toEdge = vec4(place, uSheet - place);
    vec4 share = exp(-SHARPNESS * toEdge);
    blend += dot(share, vec4(1.0));
    slope += share.xy * vec2(-1.0) + share.zw;
    float depth = -log(blend) / SHARPNESS;
    slope /= blend;

    // The film is thicker toward the foot of each bubble, and flows
    vec2 inBubble = place - own.xy;
    float swirl = sin(7.0 * place.x + 2.3 * number + 0.21 * uFlow + 2.0 * sin(5.0 * place.y + number + 0.13 * uFlow))
        + sin(9.0 * place.y - 1.7 * number - 0.17 * uFlow + 2.0 * sin(6.0 * place.x - 0.11 * uFlow));
    float thickness = 0.9 + 0.35 * fract(number * 0.618) + 1.1 * inBubble.y + 0.11 * swirl;
    // Two colours of light, strongest in turn as the film gets thicker: rose and gold against green and blue
    vec3 film = mix(vec3(1.0, 0.44, 0.60), vec3(0.22, 0.74, 0.90), 0.5 + 0.5 * cos(6.28318 * thickness));
    film = mix(film, vec3(1.0, 0.80, 0.36), 0.5 * (0.5 + 0.5 * cos(6.28318 * (1.9 * thickness + 0.3))));
    vec3 ground = mix(vec3(0.07, 0.12, 0.24), vec3(0.03, 0.05, 0.12), at.y);
    // You see more of the film's own colour where it curves away, near its borders
    float curve = exp(-13.0 * max(depth, 0.0));
    vec3 colour = mix(ground, film, 0.16 + 0.74 * curve);
    // Its borders catch the light on one side, and are in the shade on the other
    float bulge = exp(-42.0 * max(depth, 0.0));
    float light = dot(slope, normalize(vec2(-0.6, -0.8)));
    colour += 0.35 * bulge * max(light, 0.0);
    colour *= 1.0 - 0.5 * bulge * max(-light, 0.0);
    colour += 0.5 * smoothstep(0.75, 1.0, light) * smoothstep(0.012, 0.018, depth) * smoothstep(0.034, 0.024, depth);
    vec3 border = vec3(0.93, 0.97, 1.0);
    return mix(border, colour, smoothstep(-uPixel, uPixel, depth - 0.0032));
}
`;
