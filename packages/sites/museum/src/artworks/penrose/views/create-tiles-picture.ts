import { Buffer, BufferUsage, Geometry, GlProgram, Mesh, Shader } from 'pixi.js';
import { createShaderNumbers, type ShaderNumbers } from '../../shared';
import type { PatternPart } from '../models';

// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

/** Every tile in part of a pattern, as one mesh, in tile edges from the middle of it. */
export interface TilesPicture extends ShaderNumbers {
    readonly view: Mesh<Geometry, Shader>;
    readonly setTiles: (part: PatternPart) => void;
}

// ---------------------------------------------------------------------------
// Factory
// ---------------------------------------------------------------------------

export function createTilesPicture(): TilesPicture {
    // Each tile's four corners, each with its place, the middle of its tile, and the tile's colour
    const corners = new Float32Array(MAX_TILES * 4 * FLOATS_PER_CORNER);
    const buffer = new Buffer({ data: corners, usage: BufferUsage.VERTEX | BufferUsage.COPY_DST });
    const stride = FLOATS_PER_CORNER * 4;
    const indices = new Uint32Array(MAX_TILES * 6);
    for (let tile = 0; tile < MAX_TILES; tile++) {
        const first = tile * 4;
        indices.set([first, first + 1, first + 2, first, first + 2, first + 3], tile * 6);
    }
    const geometry = new Geometry({
        attributes: {
            aCorner: { buffer, format: 'float32x2', stride, offset: 0 },
            aMiddle: { buffer, format: 'float32x2', stride, offset: 8 },
            aColour: { buffer, format: 'float32x3', stride, offset: 16 },
        },
        indexBuffer: indices,
    });
    const { uniforms, declarations, ...numbers } = createShaderNumbers({ numbers: ['uIsOld', 'uSpread', 'uSize', 'uGleam'], pairs: ['uFrom'] });
    const shader = new Shader({
        glProgram: GlProgram.from({ vertex: `${VERTEX_START}${declarations}${VERTEX_END}`, fragment: FRAGMENT, name: 'museum-penrose' }),
        resources: { picture: uniforms },
    });
    const view = new Mesh({ geometry, shader });
    view.on('destroyed', () => {
        geometry.destroy(true);
        shader.destroy();
    });

    return {
        view,
        ...numbers,
        setTiles({ tiles, middleX, middleY }) {
            const { cornerXs, cornerYs, shapes, shapeCount, pairs, pairHeadings } = tiles;
            const count = Math.min(MAX_TILES, tiles.count);
            for (let tile = 0; tile < count; tile++) {
                const first = tile * 4;
                const x = (cornerXs[first] + cornerXs[first + 2]) / 2 - middleX;
                const y = (cornerYs[first] + cornerYs[first + 2]) / 2 - middleY;
                // From the thinnest shape to the squarest, and a little lighter or darker by the way the tile points
                const [red, green, blue] = GLAZES[Math.round((shapes[tile] / Math.max(1, shapeCount - 1)) * (GLAZES.length - 1))];
                const light = 0.80 + 0.28 * pairHeadings[pairs[tile]];
                for (let corner = 0; corner < 4; corner++) {
                    const at = (first + corner) * FLOATS_PER_CORNER;
                    corners[at] = cornerXs[first + corner] - middleX;
                    corners[at + 1] = cornerYs[first + corner] - middleY;
                    corners[at + 2] = x;
                    corners[at + 3] = y;
                    corners[at + 4] = red * light;
                    corners[at + 5] = green * light;
                    corners[at + 6] = blue * light;
                }
            }
            buffer.update();
            geometry.indexCount = count * 6;
            view.renderable = count > 0;
        },
    };
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** Room for as many tiles as any of the tilings needs to fill the picture. */
const MAX_TILES = 1024;
const FLOATS_PER_CORNER = 7;
/** The colours of the tiles, from the thinnest shape to the squarest: deep blue, sea green, saffron and cream. */
const GLAZES = [[0.16, 0.33, 0.58], [0.20, 0.55, 0.55], [0.85, 0.36, 0.24], [0.97, 0.76, 0.36]] as const;

const VERTEX_START = `#version 300 es
in vec2 aCorner;
in vec2 aMiddle;
in vec3 aColour;
out vec3 vColour;
uniform mat3 uProjectionMatrix;
uniform mat3 uWorldTransformMatrix;
uniform mat3 uTransformMatrix;
`;

const VERTEX_END = `
void main() {
    // How far the change has come over this tile, from 0 to 1
    float change = smoothstep(0.0, 1.0, (uSpread - distance(aMiddle, uFrom)) / 5.0);
    // The old tile is gone by half way, and the new one starts then
    float grown = uIsOld > 0.5 ? 1.0 - smoothstep(0.0, 0.55, change) : smoothstep(0.45, 1.0, change);
    float turn = (1.0 - grown) * (uIsOld > 0.5 ? -1.2 : 1.2);
    vec2 fromMiddle = (aCorner - aMiddle) * uSize * grown;
    vec2 place = aMiddle + vec2(cos(turn) * fromMiddle.x - sin(turn) * fromMiddle.y, sin(turn) * fromMiddle.x + cos(turn) * fromMiddle.y);
    mat3 toClip = uProjectionMatrix * uWorldTransformMatrix * uTransformMatrix;
    gl_Position = vec4((toClip * vec3(place, 1.0)).xy, 0.0, 1.0);
    // The gleam is a band that crosses the floor. A tile lights up as it passes, and as it changes over
    float gleam = pow(0.5 + 0.5 * cos(6.28318 * (uGleam - dot(aMiddle, vec2(0.031, 0.018)))), 12.0);
    vColour = aColour * (1.0 + 0.16 * gleam) + 0.25 * (1.0 - grown);
}
`;

const FRAGMENT = `#version 300 es
in vec3 vColour;
out vec4 finalColor;
void main() {
    finalColor = vec4(vColour, 1.0);
}
`;
