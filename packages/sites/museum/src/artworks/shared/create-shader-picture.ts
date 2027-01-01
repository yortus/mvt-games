import { BufferImageSource, Geometry, GlProgram, Mesh, Shader, type TextureSource } from 'pixi.js';
import { createShaderNumbers, type ShaderNumbers, type ShaderNumbersOptions } from './shader-numbers';

// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

/** A picture whose every pixel a shader works out on the GPU. */
export interface ShaderPicture extends ShaderNumbers {
    /** The picture, with its top left corner at the origin. It frees what it's made of as it's destroyed. */
    readonly view: Mesh<Geometry, Shader>;
    /** Sends the grid's cells to the GPU again, after they have changed. */
    readonly resendGrid: () => void;
}

// ---------------------------------------------------------------------------
// Options
// ---------------------------------------------------------------------------

export interface ShaderPictureOptions extends ShaderNumbersOptions {
    /** What the shader is called in a browser's graphics tools. */
    readonly name: string;
    readonly width: number;
    readonly height: number;
    /**
     * The GLSL that works out a pixel's colour. It defines
     * `vec3 paint(vec2 at)`, where `at` runs from (0, 0) at the top left to
     * (1, 1) at the bottom right. The uniforms are declared for it, and so is
     * `vec3 sweep(float t, vec3 offsets)`, a smooth round of colours made of
     * three waves, each a little out of step with the others.
     */
    readonly fragment: string;
    /**
     * Cells for the shader to read, such as those of a simulation. It reads
     * them with `vec4 readGrid(vec2 at)`, which blends the cells round a
     * place smoothly, so they never show as squares.
     */
    readonly grid?: PictureGrid;
    /** Textures for the shader to read, by the names given here. Whoever made one frees it. */
    readonly textures?: Readonly<Record<string, TextureSource>>;
}

export interface PictureGrid {
    readonly columns: number;
    readonly rows: number;
    /** Four numbers from 0 to 255 for each cell, a row at a time from the top. The shader reads them as 0 to 1. */
    readonly cells: Uint8Array;
}

// ---------------------------------------------------------------------------
// Factory
// ---------------------------------------------------------------------------

export function createShaderPicture(options: ShaderPictureOptions): ShaderPicture {
    const { name, width, height, fragment, grid, textures = {} } = options;
    const { uniforms, declarations, ...numbers } = createShaderNumbers(options);
    const geometry = new Geometry({
        attributes: {
            aPosition: [0, 0, width, 0, width, height, 0, height],
            aUV: [0, 0, 1, 0, 1, 1, 0, 1],
        },
        indexBuffer: [0, 1, 2, 0, 2, 3],
    });
    const cells = grid === undefined
        ? undefined
        : new BufferImageSource({ resource: grid.cells, width: grid.columns, height: grid.rows, format: 'rgba8unorm', alphaMode: 'no-premultiply-alpha' });
    const readGrid = grid === undefined ? '' : createReadGrid(grid);
    const samplers = Object.keys(textures).map((each) => `uniform sampler2D ${each};\n`).join('');
    const shader = new Shader({
        glProgram: GlProgram.from({
            vertex: VERTEX,
            fragment: `${FRAGMENT_START}${declarations}${samplers}${SWEEP}${readGrid}${fragment}${FRAGMENT_END}`,
            name: `museum-${name}`,
        }),
        resources: { picture: uniforms, ...textures, ...(cells === undefined ? {} : { uGrid: cells }) },
    });
    const view = new Mesh({ geometry, shader });
    view.on('destroyed', () => {
        geometry.destroy(true);
        shader.destroy();
        cells?.destroy();
    });
    return {
        view,
        ...numbers,
        resendGrid: () => cells?.update(),
    };
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

const VERTEX = `#version 300 es
in vec2 aPosition;
in vec2 aUV;
out vec2 vUV;
uniform mat3 uProjectionMatrix;
uniform mat3 uWorldTransformMatrix;
uniform mat3 uTransformMatrix;
void main() {
    vUV = aUV;
    mat3 toClip = uProjectionMatrix * uWorldTransformMatrix * uTransformMatrix;
    gl_Position = vec4((toClip * vec3(aPosition, 1.0)).xy, 0.0, 1.0);
}
`;

const FRAGMENT_START = `#version 300 es
precision highp float;
in vec2 vUV;
out vec4 finalColor;
`;

const SWEEP = `
vec3 sweep(float t, vec3 offsets) {
    return 0.5 + 0.5 * cos(6.28318 * (t + offsets));
}
`;

/** Reads the sixteen cells round a place in four goes, each between two cells across and two down. The weights are those of a cubic spline. */
function createReadGrid({ columns, rows }: PictureGrid): string {
    return `
uniform sampler2D uGrid;
vec4 readGrid(vec2 at) {
    const vec2 SIZE = vec2(${columns}.0, ${rows}.0);
    vec2 cell = at * SIZE - 0.5;
    vec2 part = fract(cell);
    cell -= part;
    vec2 back = 1.0 - part;
    vec2 w0 = back * back * back / 6.0;
    vec2 w1 = (4.0 - 6.0 * part * part + 3.0 * part * part * part) / 6.0;
    vec2 w3 = part * part * part / 6.0;
    vec2 w2 = 1.0 - w0 - w1 - w3;
    vec2 low = w0 + w1;
    vec2 high = w2 + w3;
    vec2 from = (cell - 0.5 + w1 / low) / SIZE;
    vec2 to = (cell + 1.5 + w3 / high) / SIZE;
    return texture(uGrid, vec2(from.x, from.y)) * low.x * low.y + texture(uGrid, vec2(to.x, from.y)) * high.x * low.y
        + texture(uGrid, vec2(from.x, to.y)) * low.x * high.y + texture(uGrid, vec2(to.x, to.y)) * high.x * high.y;
}
`;
}

const FRAGMENT_END = `
void main() {
    finalColor = vec4(paint(vUV), 1.0);
}
`;
