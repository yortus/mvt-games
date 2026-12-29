import type { Container } from 'pixi.js';
import { setRefresh, setUpdate } from '@mvtjs/pixi';
import { createShaderPicture } from '../../shared';
import type { WindmillModel } from '../models';

// ---------------------------------------------------------------------------
// Bindings
// ---------------------------------------------------------------------------

export interface WindmillViewBindings {
    /** A fixed value. The view reads all of it. */
    readonly model: WindmillModel;
    /** The picture is square. */
    readonly size: number;
}

// ---------------------------------------------------------------------------
// View
// ---------------------------------------------------------------------------

/** Draws the mill, its hill and the evening sky with a shader. The light on the mill comes up and goes down gently, which is presentation state. */
export function WindmillView({ model, size }: WindmillViewBindings): Container {
    const picture = createShaderPicture({ name: 'windmill', width: size, height: size, numbers: ['uTurn', 'uLit', 'uIsAway'], fragment: FRAGMENT });
    let lit = model.light === 'silhouette' ? 0 : 1;
    let isAway = model.light === 'facing-away';
    setUpdate(picture.view, (deltaMs) => {
        const isRightWay = isAway === (model.light === 'facing-away');
        const target = model.light !== 'silhouette' && isRightWay ? 1 : 0;
        const step = deltaMs / FADE_MS;
        lit = target > lit ? Math.min(target, lit + step) : Math.max(target, lit - step);
        // The mill turns round in the dark, where it can't be seen to
        if (lit === 0 && model.light !== 'silhouette') isAway = model.light === 'facing-away';
    });
    setRefresh(picture.view, () => {
        picture.setNumber('uTurn', model.turn);
        picture.setNumber('uLit', lit);
        picture.setNumber('uIsAway', isAway ? 1 : 0);
        picture.apply();
    });
    return picture.view;
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

const FADE_MS = 500;

const FRAGMENT = `
const float PIXEL = 1.0 / 480.0;
/** The middle of the sails, and how much narrower they look for being seen from the side. */
const vec2 HUB = vec2(0.545, 0.375);
const float NARROW = 0.62;

float cover(float outside) {
    return clamp(0.5 - outside / PIXEL, 0.0, 1.0);
}

float box(vec2 p, vec2 middle, vec2 half_) {
    vec2 off = abs(p - middle) - half_;
    return max(off.x, off.y);
}

/** Returns the four sails: a stock, with a frame of thin bars along one side of it. */
float findSails(vec2 at) {
    vec2 p = at - HUB;
    p.x /= NARROW;
    float c = cos(uTurn);
    float s = sin(uTurn);
    p = vec2(c * p.x + s * p.y, c * p.y - s * p.x);
    float outside = length(p) - 0.022;
    for (int i = 0; i < 4; i++) {
        p = vec2(-p.y, p.x);
        // The stock, which tapers
        outside = min(outside, max(abs(p.y) - mix(0.0085, 0.0045, clamp(p.x / 0.33, 0.0, 1.0)), abs(p.x - 0.165) - 0.165));
        // The frame, and the bars across it
        float inside = box(p, vec2(0.195, 0.035), vec2(0.128, 0.035));
        float bars = min(abs(abs(p.x - 0.195) - 0.126) - 0.002, abs(p.y - 0.068) - 0.0025);
        bars = min(bars, abs(p.y - 0.034) - 0.0016);
        bars = min(bars, abs(fract(p.x / 0.0213) - 0.5) * 0.0213 - 0.0014);
        outside = min(outside, max(inside, bars));
    }
    return cover(outside);
}

/** Returns the tower, which narrows as it goes up, and its cap. */
float findTower(vec2 at) {
    float up = (0.86 - at.y) / 0.46;
    float body = max(abs(at.x - 0.5) - mix(0.098, 0.056, up), max(at.y - 0.88, 0.40 - at.y));
    // A cap like an upturned boat, with the shaft out of one side of it
    vec2 cap = (at - vec2(0.5, 0.405)) / vec2(0.074, 0.075);
    float dome = max((length(cap) - 1.0) * 0.07, at.y - 0.408);
    float shaft = box(at, vec2(0.533, 0.379), vec2(0.024, 0.009));
    return cover(min(min(body, dome), shaft));
}

vec3 paint(vec2 at) {
    // The last of the light, low in the sky
    vec3 colour = mix(vec3(0.98, 0.62, 0.30), vec3(0.93, 0.47, 0.35), smoothstep(0.80, 0.62, at.y));
    colour = mix(colour, vec3(0.55, 0.33, 0.44), smoothstep(0.66, 0.40, at.y));
    colour = mix(colour, vec3(0.17, 0.18, 0.34), smoothstep(0.44, 0.0, at.y));
    colour += vec3(0.32, 0.22, 0.08) * exp(-22.0 * dot(at - vec2(0.18, 0.80), at - vec2(0.18, 0.80)));
    // Thin bars of cloud
    float bank = sin(at.x * 5.0 + 9.0 * at.y) + 0.6 * sin(at.x * 11.0 - 3.0);
    colour = mix(colour, vec3(0.42, 0.25, 0.36), 0.35 * smoothstep(0.55, 1.0, sin(at.y * 62.0 + bank)) * smoothstep(0.25, 0.45, at.y) * smoothstep(0.72, 0.55, at.y));

    vec3 dark = vec3(0.045, 0.04, 0.075);
    // Distant trees, and the hill
    float far = 0.835 + 0.008 * sin(at.x * 34.0) + 0.006 * sin(at.x * 71.0 + 1.0) + 0.005 * sin(at.x * 143.0);
    colour = mix(colour, vec3(0.19, 0.12, 0.20), cover(far - at.y));
    float hill = 0.845 + 0.55 * (at.x - 0.5) * (at.x - 0.5);
    colour = mix(colour, dark, cover(hill - at.y));

    // The light falls from the left
    float round_ = (at.x - 0.5) / 0.09;
    vec3 stone = vec3(0.78, 0.70, 0.60) * (0.62 - 0.42 * round_);
    stone *= 1.0 - 0.10 * step(0.90, fract(at.y * 34.0));
    float isCap = step(at.y, 0.408);
    stone = mix(stone, vec3(0.42, 0.24, 0.20) * (0.95 - 0.45 * round_), isCap);
    // A door and two windows, all on the side with the sails
    float holes = min(box(at, vec2(0.52, 0.835), vec2(0.016, 0.032)), min(box(at, vec2(0.518, 0.66), vec2(0.010, 0.014)), box(at, vec2(0.516, 0.53), vec2(0.009, 0.012))));
    stone = mix(stone, vec3(0.13, 0.10, 0.11), cover(holes) * (1.0 - uIsAway));
    vec3 tower = mix(dark, stone, uLit);
    vec3 sails = mix(dark, mix(vec3(0.93, 0.87, 0.76), vec3(0.50, 0.42, 0.40), uIsAway), uLit);
    float isTower = findTower(at);
    float isSail = findSails(at);
    // Facing toward us, the sails are in front of the tower. Facing away, they're behind it
    colour = uIsAway > 0.5 ? mix(mix(colour, sails, isSail), tower, isTower) : mix(mix(colour, tower, isTower), sails, isSail);
    return colour;
}
`;
