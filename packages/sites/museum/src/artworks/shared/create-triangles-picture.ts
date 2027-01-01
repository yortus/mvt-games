import { Buffer, BufferUsage, Geometry, GlProgram, Mesh, Shader, State } from 'pixi.js';

// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

/**
 * Thousands of triangles, each in one flat colour, drawn as one mesh. The CPU
 * places them again for every picture. They're drawn in the order that they're
 * added, so a later one covers those under it.
 */
export interface TrianglesPicture {
    /** The triangles. It frees what it's made of as it's destroyed. */
    readonly view: Mesh<Geometry, Shader>;
    /** Takes them all away, to start again. */
    readonly clear: () => void;
    /** Adds a triangle, up to the number that it was created with. */
    readonly addTriangle: (ax: number, ay: number, bx: number, by: number, cx: number, cy: number, colour: number) => void;
    /** Sends what has been added to the GPU. */
    readonly apply: () => void;
}

// ---------------------------------------------------------------------------
// Options
// ---------------------------------------------------------------------------

export interface TrianglesPictureOptions {
    /** The most triangles that it draws. */
    readonly triangleCount: number;
}

// ---------------------------------------------------------------------------
// Factory
// ---------------------------------------------------------------------------

export function createTrianglesPicture({ triangleCount }: TrianglesPictureOptions): TrianglesPicture {
    // Three corners to a triangle, and x, y and a colour to a corner
    const numbers = new Float32Array(triangleCount * 9);
    const colours = new Uint32Array(numbers.buffer);
    const buffer = new Buffer({ data: numbers, usage: BufferUsage.VERTEX | BufferUsage.COPY_DST });
    const indexBuffer = Uint32Array.from({ length: triangleCount * 3 }, (_, i) => i);
    const geometry = new Geometry({
        attributes: {
            aPosition: { buffer, format: 'float32x2', stride: 12, offset: 0 },
            aColour: { buffer, format: 'unorm8x4', stride: 12, offset: 8 },
        },
        indexBuffer,
    });
    const shader = new Shader({ glProgram: GlProgram.from({ vertex: VERTEX, fragment: FRAGMENT, name: 'museum-triangles' }) });
    const view = new Mesh({ geometry, shader, state: State.for2d() });
    view.on('destroyed', () => {
        geometry.destroy(true);
        shader.destroy();
    });
    let used = 0;
    let shown = 0;
    return {
        view,

        clear() {
            used = 0;
        },

        addTriangle(ax, ay, bx, by, cx, cy, colour) {
            if (used + 9 > numbers.length) return;
            // Stored with red first
            const packed = (0xff000000 | ((colour & 0xff) << 16) | (colour & 0xff00) | (colour >> 16)) >>> 0;
            addCorner(ax, ay, packed);
            addCorner(bx, by, packed);
            addCorner(cx, cy, packed);
        },

        apply() {
            // Any left over from the last picture shrink to nothing
            if (shown > used) numbers.fill(0, used, shown);
            shown = used;
            buffer.update();
        },
    };

    function addCorner(x: number, y: number, packed: number): void {
        numbers[used] = x;
        numbers[used + 1] = y;
        colours[used + 2] = packed;
        used += 3;
    }
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

const VERTEX = `#version 300 es
in vec2 aPosition;
in vec4 aColour;
flat out vec4 vColour;
uniform mat3 uProjectionMatrix;
uniform mat3 uWorldTransformMatrix;
uniform mat3 uTransformMatrix;
void main() {
    vColour = aColour;
    mat3 toClip = uProjectionMatrix * uWorldTransformMatrix * uTransformMatrix;
    gl_Position = vec4((toClip * vec3(aPosition, 1.0)).xy, 0.0, 1.0);
}
`;

const FRAGMENT = `#version 300 es
precision highp float;
flat in vec4 vColour;
out vec4 finalColor;
void main() {
    finalColor = vec4(vColour.rgb, 1.0);
}
`;
