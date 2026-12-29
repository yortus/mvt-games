import type { Container } from 'pixi.js';
import { setRefresh } from '@mvtjs/pixi';
import { createShaderPicture } from '../../shared';
import type { StretchedEyeModel } from '../models';

// ---------------------------------------------------------------------------
// Bindings
// ---------------------------------------------------------------------------

export interface StretchedEyeViewBindings {
    /** A fixed value. The view reads all of it. */
    readonly model: StretchedEyeModel;
    /** The place that it looks right from: how far left of the picture's middle, and how far out from it, in heights of the picture. */
    readonly viewpoint: { readonly left: number; readonly out: number };
    readonly width: number;
    readonly height: number;
}

// ---------------------------------------------------------------------------
// View
// ---------------------------------------------------------------------------

/**
 * Draws an eye, stretched along the wall. For each pixel, a shader works out
 * the way that someone at the viewpoint looks to see it, and paints it with
 * what an eye right in front of them would have there.
 */
export function StretchedEyeView({ model, viewpoint, width, height }: StretchedEyeViewBindings): Container {
    const picture = createShaderPicture({
        name: 'stretched-eye', width, height, numbers: ['uClosed', 'uPupil'], pairs: ['uGaze', 'uViewpoint', 'uSize'], fragment: FRAGMENT,
    });
    picture.setPair('uViewpoint', viewpoint.left, viewpoint.out);
    picture.setPair('uSize', width / height, 1);
    setRefresh(picture.view, () => {
        picture.setNumber('uClosed', model.closed);
        picture.setNumber('uPupil', model.pupil);
        picture.setPair('uGaze', model.gazeX, model.gazeY);
        picture.apply();
    });
    return picture.view;
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

const FRAGMENT = `
/** The way to the middle of the eye, as an angle from the wall, for someone at the viewpoint. */
const float MIDDLE = 0.32;
/** How big the eye is, for one as wide as an arm's length away. */
const float SIZE = 0.80;

float hash(float n) {
    return fract(sin(n * 91.7) * 43758.5453);
}

/** Smooth random bands, for the hairs of a brush and the threads of the iris. */
float bands(float at) {
    float cell = floor(at);
    float part = at - cell;
    part = part * part * (3.0 - 2.0 * part);
    return mix(hash(cell), hash(cell + 1.0), part);
}

/** Returns how high a lid is, at a place across the eye from -1 to 1. */
float findLid(float across, float top) {
    float arch = max(0.0, 1.0 - across * across);
    return top * pow(arch, 0.72);
}

vec3 paintEye(vec2 p) {
    float pixel = 0.7 * length(vec2(length(dFdx(p)), length(dFdy(p))));
    // Warm paint, brushed round the eye
    float away = length(p * vec2(0.8, 1.25));
    float turn = atan(p.y * 1.25, p.x * 0.8);
    float brush = bands(away * 60.0 + 1.5 * bands(turn * 5.0 + 20.0)) - 0.5;
    vec3 colour = mix(vec3(0.90, 0.66, 0.50), vec3(0.78, 0.46, 0.33), smoothstep(0.10, 0.42, away)) + 0.07 * brush;
    vec2 q = p / vec2(0.27, 0.27);
    float open = 1.0 - 0.96 * uClosed;
    float upper = findLid(q.x, 0.50 * open);
    float lower = findLid(q.x, -0.36 + 0.06 * uClosed);
    // The fold over the lid, and the shade under the eye
    float fold = abs(q.y - findLid(q.x * 0.92, 0.72)) * 0.27;
    colour = mix(colour, vec3(0.47, 0.22, 0.17), 0.75 * smoothstep(0.012, 0.002, fold) * smoothstep(1.05, 0.85, abs(q.x)));
    colour = mix(colour, vec3(0.62, 0.32, 0.26), 0.45 * smoothstep(0.055, 0.0, abs(p.y + 0.135 - 0.25 * p.x * p.x)) * smoothstep(0.26, 0.05, abs(p.x)));
    // The brow, made of hairs
    float arch = p.y - (0.262 - 1.05 * (p.x + 0.02) * (p.x + 0.02));
    float hairs = bands((p.x + 0.65 * arch) * 210.0);
    float isBrow = smoothstep(0.042, 0.018, abs(arch) + 0.020 * hairs + 0.035 * smoothstep(0.10, 0.30, abs(p.x)));
    colour = mix(colour, vec3(0.21, 0.12, 0.10), 0.92 * isBrow * step(abs(p.x), 0.30));

    float isInside = min(upper - q.y, q.y - lower) * 0.27;
    isInside = abs(q.x) < 1.0 ? isInside : -1.0;
    vec3 white = vec3(0.95, 0.92, 0.87) - 0.22 * abs(q.x) * abs(q.x) - 0.25 * smoothstep(0.045, 0.0, (upper - q.y) * 0.27);
    // The corner nearer the nose
    white = mix(white, vec3(0.85, 0.50, 0.46), smoothstep(-0.80, -0.96, q.x));
    vec2 iris = p - vec2(0.075 * uGaze.x, 0.015 + 0.045 * uGaze.y);
    float out_ = length(iris);
    float round_ = atan(iris.y, iris.x);
    float threads = 0.65 * bands(round_ * 24.0 + 80.0) + 0.35 * bands(round_ * 61.0 + 300.0);
    vec3 blue = mix(vec3(0.10, 0.36, 0.50), vec3(0.46, 0.76, 0.76), threads * smoothstep(0.098, 0.040, out_));
    blue = mix(blue, vec3(0.80, 0.62, 0.26), 0.7 * smoothstep(0.052, 0.030, out_));
    blue *= 1.0 - 0.75 * smoothstep(0.078, 0.098, out_);
    blue *= 1.0 - 0.45 * smoothstep(0.05, 0.0, (upper - q.y) * 0.27);
    white = mix(white, blue, smoothstep(0.099 + pixel, 0.099 - pixel, out_));
    float pupil = mix(0.018, 0.066, uPupil);
    white = mix(white, vec3(0.03, 0.03, 0.05), smoothstep(pupil + pixel, pupil - pixel, out_));
    white = mix(white, vec3(1.0), smoothstep(0.017 + pixel, 0.017 - pixel, length(p - vec2(0.075 * uGaze.x + 0.034, 0.055 + 0.045 * uGaze.y))));
    colour = mix(colour, white, smoothstep(-pixel, pixel, isInside));

    // Lashes, which fan out from the edge of the upper lid
    float over = (q.y - upper) * 0.27;
    float fan = (q.x + over * -2.2 * q.x) * 13.0;
    float lash = abs(fract(fan) - 0.5) * 0.041;
    float reach = 0.055 * (0.6 + 0.4 * hash(floor(fan)));
    float isLash = step(0.0, over) * step(abs(q.x), 0.96) * smoothstep(0.0055 + pixel, 0.0035, lash + 0.0060 * over / reach) * step(over, reach);
    colour = mix(colour, vec3(0.08, 0.05, 0.06), isLash);
    float edge = min(abs(over), 1.0);
    colour = mix(colour, vec3(0.08, 0.05, 0.06), smoothstep(0.0085 + pixel, 0.0085 - pixel, edge) * step(abs(q.x), 1.0));
    float under = abs(q.y - lower) * 0.27;
    return mix(colour, vec3(0.42, 0.19, 0.17), 0.7 * smoothstep(0.004 + pixel, 0.004 - pixel, under) * step(abs(q.x), 1.0));
}

vec3 paint(vec2 at) {
    vec2 wall = (at - 0.5) * uSize;
    // From the viewpoint to this pixel: along the wall, up it, and in to it
    vec3 way = vec3(wall.x + uViewpoint.x, -wall.y, uViewpoint.y);
    vec3 forward = vec3(cos(MIDDLE), 0.0, sin(MIDDLE));
    vec3 right = vec3(sin(MIDDLE), 0.0, -cos(MIDDLE));
    float depth = dot(way, forward);
    return paintEye(vec2(dot(way, right), way.y) / (depth * SIZE) + vec2(0.01, 0.03));
}
`;
