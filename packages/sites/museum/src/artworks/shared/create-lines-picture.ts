import { Buffer, BufferUsage, Geometry, GlProgram, Mesh, Shader } from 'pixi.js';
import { createShaderNumbers, type ShaderNumbers, type ShaderNumbersOptions } from './shader-numbers';

// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

/**
 * Thousands of straight lines, drawn as one mesh. The GPU works out where
 * each one goes, so lines that move cost the CPU nothing.
 */
export interface LinesPicture extends ShaderNumbers {
    /** The lines. It frees what it's made of as it's destroyed. */
    readonly view: Mesh<Geometry, Shader>;
    /** Draws only the first `count` lines, up to the number that it was created with. */
    readonly showLines: (count: number) => void;
    /** Sends a path, or a list of spots or facts, to the GPU again, after its numbers have changed. */
    readonly resend: (name: string) => void;
}

// ---------------------------------------------------------------------------
// Options
// ---------------------------------------------------------------------------

export interface LinesPictureOptions extends ShaderNumbersOptions {
    /** What the shader is called in a browser's graphics tools. */
    readonly name: string;
    /** The most lines that it draws. */
    readonly lineCount: number;
    /**
     * Paths for the lines to follow, as x and y one after another. Each path
     * has a point more than there are lines. For a path called `aPath`, the
     * shader reads a line's two ends as `aPathFrom` and `aPathTo`.
     */
    readonly paths?: Readonly<Record<string, Float32Array>>;
    /** Places that the shader reads by the names given here, as x and y one after another, with one place for each line. */
    readonly spots?: Readonly<Record<string, Float32Array>>;
    /** Other numbers that the shader reads, one for each line. */
    readonly facts?: Readonly<Record<string, Float32Array>>;
    /** Whether the lines are light, which adds up where they cross, rather than ink. */
    readonly isLight?: boolean;
    /**
     * Whether each line has round ends, so that a path turns its corners
     * without a gap. A path of see-through lines goes without them, since
     * they'd show as dots where they overlap.
     */
    readonly hasRoundEnds?: boolean;
    /** Whether each line is a round thread of wet paint, which shines along the side that faces the light. */
    readonly isGlossy?: boolean;
    /** Whether each line fades from its middle to its edges, like a glow, rather than being solid. It suits lines of light. */
    readonly isSoft?: boolean;
    /**
     * The GLSL that places a line. It defines `void placeLine(float line,
     * float end, out vec2 from, out vec2 to, out float width, out vec4
     * colour)`, where `line` counts from 0. It's called for each end of a
     * line, with `end` as 0 and then 1, so that the colour can change along
     * it. A line whose ends are in one place is a dot.
     */
    readonly place: string;
}

// ---------------------------------------------------------------------------
// Factory
// ---------------------------------------------------------------------------

export function createLinesPicture(options: LinesPictureOptions): LinesPicture {
    const { name, lineCount, paths = {}, spots = {}, facts = {}, isLight = false, hasRoundEnds = false, isSoft = false, isGlossy = false, place } = options;
    const { uniforms, declarations, ...numbers } = createShaderNumbers(options);
    const buffers = new Map([...Object.entries(paths), ...Object.entries(spots), ...Object.entries(facts)].map(([each, data]) => (
        [each, new Buffer({ data, usage: BufferUsage.VERTEX | BufferUsage.COPY_DST })]
    )));
    // One rectangle, which the GPU draws again for each line
    const geometry = new Geometry({
        attributes: {
            aCorner: [0, -1, 1, -1, 1, 1, 0, 1],
            ...Object.fromEntries(Object.keys(paths).flatMap((each) => [
                [`${each}From`, { buffer: buffers.get(each), format: 'float32x2', stride: 8, offset: 0, instance: true }],
                [`${each}To`, { buffer: buffers.get(each), format: 'float32x2', stride: 8, offset: 8, instance: true }],
            ])),
            ...Object.fromEntries(Object.keys(spots).map((each) => [each, { buffer: buffers.get(each), format: 'float32x2', stride: 8, offset: 0, instance: true }])),
            ...Object.fromEntries(Object.keys(facts).map((each) => [each, { buffer: buffers.get(each), format: 'float32', stride: 4, offset: 0, instance: true }])),
        },
        indexBuffer: [0, 1, 2, 0, 2, 3],
        instanceCount: lineCount,
    });
    const attributes = [
        ...Object.keys(paths).map((each) => `in vec2 ${each}From;\nin vec2 ${each}To;`),
        ...Object.keys(spots).map((each) => `in vec2 ${each};`),
        ...Object.keys(facts).map((each) => `in float ${each};`),
    ].join('\n');
    const shader = new Shader({
        glProgram: GlProgram.from({
            vertex: `${VERTEX_START}${attributes}\n${declarations}${place}${createVertexEnd(hasRoundEnds)}`,
            fragment: createFragment({ isLight, isSoft, isGlossy }),
            name: `museum-${name}`,
        }),
        resources: { picture: uniforms },
    });
    const view = new Mesh({ geometry, shader });
    if (isLight) view.blendMode = 'add';
    view.on('destroyed', () => {
        geometry.destroy(true);
        shader.destroy();
    });
    return {
        view,
        ...numbers,
        showLines(count) {
            geometry.instanceCount = Math.min(lineCount, count);
        },
        resend(each) {
            buffers.get(each)?.update();
        },
    };
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** Pixi writes shaders for WebGL 1 unless their source says otherwise, and that has no `gl_InstanceID`. */
const VERTEX_START = `#version 300 es
in vec2 aCorner;
out vec2 vAt;
out vec2 vSize;
flat out vec2 vAlong;
out vec4 vColour;
uniform mat3 uProjectionMatrix;
uniform mat3 uWorldTransformMatrix;
uniform mat3 uTransformMatrix;
`;

function createVertexEnd(hasRoundEnds: boolean): string {
    return `
void main() {
    vec2 from;
    vec2 to;
    float width;
    placeLine(float(gl_InstanceID), aCorner.x, from, to, width, vColour);
    vec2 along = to - from;
    float reach = length(along);
    along = reach > 1e-5 ? along / reach : vec2(1.0, 0.0);
    // A little wider than the line, for its soft edge
    float side = 0.5 * width + 1.0;
    float end = ${hasRoundEnds ? 'side' : '0.0'};
    vAt = vec2(mix(-end, reach + end, aCorner.x), aCorner.y * side);
    vSize = vec2(reach, 0.5 * width);
    vAlong = along;
    vec2 place = from + along * vAt.x + vec2(-along.y, along.x) * vAt.y;
    mat3 toClip = uProjectionMatrix * uWorldTransformMatrix * uTransformMatrix;
    gl_Position = vec4((toClip * vec3(place, 1.0)).xy, 0.0, 1.0);
}
`;
}

function createFragment({ isLight, isSoft, isGlossy }: { readonly isLight: boolean; readonly isSoft: boolean; readonly isGlossy: boolean }): string {
    return `#version 300 es
precision highp float;
in vec2 vAt;
in vec2 vSize;
flat in vec2 vAlong;
in vec4 vColour;
out vec4 finalColor;
void main() {
    float outside = length(vec2(vAt.x - clamp(vAt.x, 0.0, vSize.x), vAt.y)) - vSize.y;
    float pixel = length(vec2(dFdx(vAt.y), dFdy(vAt.y)));
    ${isSoft
        ? 'float cover = pow(clamp(-outside / max(vSize.y, 1e-4), 0.0, 1.0), 2.5) * vColour.a;'
        : 'float cover = clamp(0.5 - outside / max(pixel, 1e-4), 0.0, 1.0) * vColour.a;'}
    vec3 colour = vColour.rgb;${isGlossy ? GLOSS : ''}
    finalColor = vec4(colour * cover, ${isLight ? '0.0' : 'cover'});
}
`;
}

/** Lights a line from the top left, as if it were half of a round thread lying on the picture. */
const GLOSS = `
    // Only a dot is round along its length. A line's end is shaded like the rest of it, so that the next line carries it on
    vec2 off = vec2(vSize.x > 1e-4 ? 0.0 : vAt.x, vAt.y) / max(vSize.y, 1e-4);
    vec2 slope = vAlong * off.x + vec2(-vAlong.y, vAlong.x) * off.y;
    float facing = dot(slope, vec2(-0.55, -0.83));
    colour *= 1.0 + 0.20 * facing;
    // The shine is a thin line, partway down the side in the light
    float shine = (facing - 0.45) / 0.16;
    colour += 0.42 * exp(-shine * shine) * exp(-2.0 * (dot(slope, slope) - facing * facing));`;
