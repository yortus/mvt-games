import { Buffer, BufferUsage, Geometry, GlProgram, Mesh, Shader } from 'pixi.js';
import { createShaderNumbers } from './shader-numbers';

// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

/**
 * Brush strokes, drawn as one mesh, each on top of the ones before it. The
 * GPU bends each stroke along its way, and draws the marks of the brush's
 * hairs along it. The paint is thick, so it catches the light.
 */
export interface StrokesPicture {
    /** The strokes. It frees what it's made of as it's destroyed. */
    readonly view: Mesh<Geometry, Shader>;
    /** Shows the first `count` strokes. The last few of them are still being painted, so a count with a fraction shows part of a stroke. */
    readonly showStrokes: (count: number) => void;
    /** Sets how much of the paint is left, from 0 to 1. */
    readonly setStrength: (strength: number) => void;
    /** Sets how wide the strokes are, as a share of their own widths. */
    readonly setWidth: (scale: number) => void;
    /** Sends the strokes' numbers to the GPU again, after they have changed. */
    readonly resend: () => void;
}

/** Strokes, as lists of numbers. */
export interface Strokes {
    /** Where each stroke starts, the place that it bends toward, and where it ends, as x and y one after another. */
    readonly starts: Float32Array;
    readonly bends: Float32Array;
    readonly ends: Float32Array;
    readonly widths: Float32Array;
    /** Each one's red, green and blue, from 0 to 1. */
    readonly colours: Float32Array;
}

// ---------------------------------------------------------------------------
// Options
// ---------------------------------------------------------------------------

export interface StrokesPictureOptions {
    /** What the shader is called in a browser's graphics tools. */
    readonly name: string;
    readonly strokes: Strokes;
    /** The size on the screen of a length of 1 in the strokes' own numbers. */
    readonly scale: number;
    /** How many strokes are being painted at once. */
    readonly brushCount?: number;
}

// ---------------------------------------------------------------------------
// Factories
// ---------------------------------------------------------------------------

/** Creates room for a number of strokes. */
export function createStrokes(count: number): Strokes {
    return {
        starts: new Float32Array(count * 2),
        bends: new Float32Array(count * 2),
        ends: new Float32Array(count * 2),
        widths: new Float32Array(count),
        colours: new Float32Array(count * 3),
    };
}

export function createStrokesPicture({ name, strokes, scale, brushCount = 6 }: StrokesPictureOptions): StrokesPicture {
    const { uniforms, declarations, setNumber, apply } = createShaderNumbers({ numbers: ['uShown', 'uStrength', 'uWidth', 'uScale', 'uBrushCount'] });
    const strokeCount = strokes.widths.length;
    const createBuffer = (data: Float32Array): Buffer => new Buffer({ data, usage: BufferUsage.VERTEX | BufferUsage.COPY_DST });
    const buffers = {
        aStart: createBuffer(strokes.starts), aBend: createBuffer(strokes.bends), aEnd: createBuffer(strokes.ends), aWidth: createBuffer(strokes.widths),
        aColour: createBuffer(strokes.colours),
    };
    const pair = { format: 'float32x2', stride: 8, offset: 0, instance: true } as const;
    // One strip, which the GPU draws again for each stroke
    const corners: number[] = [];
    const indices: number[] = [];
    for (let i = 0; i <= PIECES; i++) {
        corners.push(i / PIECES, -1, i / PIECES, 1);
        if (i < PIECES) indices.push(2 * i, 2 * i + 1, 2 * i + 2, 2 * i + 1, 2 * i + 3, 2 * i + 2);
    }
    const geometry = new Geometry({
        attributes: {
            aCorner: corners,
            aStart: { buffer: buffers.aStart, ...pair },
            aBend: { buffer: buffers.aBend, ...pair },
            aEnd: { buffer: buffers.aEnd, ...pair },
            aWidth: { buffer: buffers.aWidth, format: 'float32', stride: 4, offset: 0, instance: true },
            aColour: { buffer: buffers.aColour, format: 'float32x3', stride: 12, offset: 0, instance: true },
        },
        indexBuffer: indices,
        instanceCount: strokeCount,
    });
    const shader = new Shader({
        glProgram: GlProgram.from({ vertex: `${VERTEX_START}${declarations}${VERTEX_END}`, fragment: FRAGMENT, name: `museum-${name}` }),
        resources: { picture: uniforms },
    });
    const view = new Mesh({ geometry, shader });
    view.on('destroyed', () => {
        geometry.destroy(true);
        shader.destroy();
    });
    setNumber('uScale', scale);
    setNumber('uBrushCount', brushCount);
    setNumber('uWidth', 1);
    setNumber('uStrength', 1);
    showStrokes(strokeCount);
    return {
        view,
        showStrokes,
        setStrength(strength) {
            setNumber('uStrength', strength);
            apply();
        },
        setWidth(width) {
            setNumber('uWidth', width);
            apply();
        },
        resend() {
            buffers.aStart.update();
            buffers.aBend.update();
            buffers.aEnd.update();
            buffers.aWidth.update();
            buffers.aColour.update();
        },
    };

    function showStrokes(count: number): void {
        // The first `count` are finished only if there are more to come
        const shown = count >= strokeCount ? strokeCount + brushCount : count;
        geometry.instanceCount = Math.min(strokeCount, Math.ceil(shown));
        setNumber('uShown', shown);
        apply();
    }
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** How many straight pieces a stroke bends in. */
const PIECES = 7;

const VERTEX_START = `#version 300 es
in vec2 aCorner;
in vec2 aStart;
in vec2 aBend;
in vec2 aEnd;
in float aWidth;
in vec3 aColour;
out vec2 vAt;
out vec3 vColour;
flat out float vSeed;
flat out float vLong;
flat out float vDone;
out float vLit;
uniform mat3 uProjectionMatrix;
uniform mat3 uWorldTransformMatrix;
uniform mat3 uTransformMatrix;
`;

const VERTEX_END = `
void main() {
    float along = aCorner.x;
    vec2 first = mix(aStart, aBend, along);
    vec2 second = mix(aBend, aEnd, along);
    vec2 way = second - first;
    way = length(way) > 1e-6 ? normalize(way) : vec2(1.0, 0.0);
    float width = aWidth * uWidth;
    vec2 place = mix(first, second, along) + vec2(-way.y, way.x) * aCorner.y * 0.5 * width;
    float reach = length(aBend - aStart) + length(aEnd - aBend);
    vAt = vec2(along, aCorner.y);
    vColour = aColour;
    vSeed = fract(float(gl_InstanceID) * 0.618034) * 50.0;
    vLong = reach / max(width, 1e-5);
    vDone = clamp((uShown - float(gl_InstanceID)) / uBrushCount, 0.0, 1.0);
    // Light comes from the top left, so the side of a ridge that faces it is brighter
    vLit = dot(vec2(-way.y, way.x), vec2(-0.55, -0.83));
    mat3 toClip = uProjectionMatrix * uWorldTransformMatrix * uTransformMatrix;
    gl_Position = vec4((toClip * vec3(place * uScale, 1.0)).xy, 0.0, 1.0);
}
`;

const FRAGMENT = `#version 300 es
precision highp float;
in vec2 vAt;
in vec3 vColour;
flat in float vSeed;
flat in float vLong;
flat in float vDone;
in float vLit;
out vec4 finalColor;
uniform float uStrength;

float pick(vec2 cell) {
    return fract(sin(dot(cell, vec2(127.1, 311.7))) * 43758.5453);
}

// A smooth, uneven surface, and then how steeply it rises across the stroke
vec2 noise(vec2 at) {
    vec2 cell = floor(at);
    vec2 part = at - cell;
    vec2 rise = 6.0 * part * (1.0 - part);
    part = part * part * (3.0 - 2.0 * part);
    float a = pick(cell);
    float b = pick(cell + vec2(1.0, 0.0));
    float c = pick(cell + vec2(0.0, 1.0));
    float d = pick(cell + vec2(1.0, 1.0));
    return vec2(mix(mix(a, b, part.x), mix(c, d, part.x), part.y), rise.x * mix(b - a, d - c, part.y));
}

// How high the paint stands, and how steeply it rises: a few thick ridges, the marks of finer hairs, and the paint heaped up along both edges
vec2 findHeight(float across, float along) {
    vec2 ridges = noise(vec2(across * 3.2 + vSeed * 7.0, along * 0.45 + vSeed));
    vec2 hairs = noise(vec2(across * 8.0 + vSeed * 3.0, along * 0.8 + vSeed));
    float heap = clamp((abs(across) - 0.50) / 0.35, 0.0, 1.0);
    return vec2(0.68 * ridges.x + 0.32 * hairs.x + 0.30 * heap * heap * (3.0 - 2.0 * heap),
        2.18 * ridges.y + 2.56 * hairs.y + sign(across) * 5.14 * heap * (1.0 - heap));
}

void main() {
    // Hairs run along the stroke, so they change quickly across it, and slowly along it
    float along = vAt.x * vLong;
    vec2 height = findHeight(vAt.y, along);
    float hair = min(1.0, height.x);
    float pixel = max(fwidth(vAt.y), 1e-4);
    float edge = (0.93 - 0.30 * hair - abs(vAt.y) + 0.10) / pixel;
    // A brush is round, so both ends of a stroke are too
    float curve = 0.42 * vAt.y * vAt.y;
    float toStart = along - 0.25 * hair - curve;
    float toEnd = vLong * vDone - along - 0.60 * hair - curve;
    float ends = min(toStart, toEnd) / max(fwidth(along), 1e-4);
    float cover = clamp(min(edge, ends) + 0.5, 0.0, 1.0);
    // The brush runs out of paint, and leaves gaps between its hairs
    cover *= 1.0 - 0.75 * smoothstep(0.45, 1.0, vAt.x) * smoothstep(0.52, 0.36, hair);
    float relief = clamp(height.y * vLit * 0.060, -0.14, 0.14);
    vec3 colour = vColour * (0.90 + 0.18 * hair) - relief * (0.30 + 0.70 * vColour);
    cover *= uStrength;
    finalColor = vec4(clamp(colour, 0.0, 1.0) * cover, cover);
}
`;
