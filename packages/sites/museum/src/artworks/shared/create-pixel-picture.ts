import type { Geometry, Mesh, Shader } from 'pixi.js';
import { createShaderPicture, type ShaderPictureOptions } from './create-shader-picture';
import type { ShaderNumbers } from './shader-numbers';

// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

/**
 * A picture made of squares that holds a number for each square, and a list
 * of the colour that each number stands for, as an old computer's screen
 * did. A change to the list shows at once in every square that uses it.
 */
export interface PixelPicture extends ShaderNumbers {
    readonly view: Mesh<Geometry, Shader>;
    /** Copies in the number of every square, a row at a time from the top. */
    readonly setSquares: (numbers: Uint8Array) => void;
    /** Changes one colour in the list, from 0x000000 to 0xffffff. `apply` sends the list on. */
    readonly setColour: (index: number, colour: number) => void;
}

// ---------------------------------------------------------------------------
// Options
// ---------------------------------------------------------------------------

export interface PixelPictureOptions extends Omit<ShaderPictureOptions, 'fragment' | 'grid' | 'textures'> {
    readonly columns: number;
    readonly rows: number;
    /** How many colours the list holds, up to 64. */
    readonly colourCount: number;
    /**
     * GLSL that changes each square's colour before it's drawn. It defines
     * `vec3 finish(vec3 colour, int number, vec2 place)`, where `place` is
     * measured in squares from the top left. Without it, nothing changes.
     */
    readonly finish?: string;
}

// ---------------------------------------------------------------------------
// Factory
// ---------------------------------------------------------------------------

export function createPixelPicture({ columns, rows, colourCount, finish = PLAIN_FINISH, tripleLists, ...rest }: PixelPictureOptions): PixelPicture {
    const cells = new Uint8Array(columns * rows * 4);
    const colours = new Float32Array(3 * colourCount);
    const { view, resendGrid, apply, ...numbers } = createShaderPicture({
        ...rest,
        tripleLists: { ...tripleLists, uColours: colourCount },
        grid: { columns, rows, cells },
        fragment: `
${finish}
vec3 paint(vec2 at) {
    vec2 place = at * vec2(${columns}.0, ${rows}.0);
    ivec2 square = clamp(ivec2(place), ivec2(0), ivec2(${columns - 1}, ${rows - 1}));
    int number = int(texelFetch(uGrid, square, 0).r * 255.0 + 0.5);
    return finish(uColours[number], number, place);
}
`,
    });
    return {
        ...numbers,
        view,
        setSquares(squares) {
            for (let i = 0; i < squares.length; i++) cells[i * 4] = squares[i];
            resendGrid();
        },
        setColour(index, colour) {
            colours[index * 3] = ((colour >> 16) & 255) / 255;
            colours[index * 3 + 1] = ((colour >> 8) & 255) / 255;
            colours[index * 3 + 2] = (colour & 255) / 255;
        },
        apply() {
            numbers.setTripleList('uColours', colours);
            apply();
        },
    };
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

const PLAIN_FINISH = 'vec3 finish(vec3 colour, int number, vec2 place) { return colour; }';
