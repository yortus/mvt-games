import { BufferImageSource } from 'pixi.js';
import { LAND_LENGTH, LAND_WIDTH, type ValleyLand } from '../models';

// ---------------------------------------------------------------------------
// Factory
// ---------------------------------------------------------------------------

/**
 * Creates a texture of the land's heights, for a shader to read. The GPU
 * blends from one height to the next, and repeats the land past its edges.
 *
 * Its numbers have only about three digits each, which would show as steps on
 * a gentle slope. So each height is in two parts, which the shader adds up:
 * the whole number, and the rest.
 */
export function createLandTexture({ heights }: ValleyLand): BufferImageSource {
    const halves = new Uint16Array(heights.length * 4);
    for (let i = 0; i < heights.length; i++) {
        const whole = Math.floor(heights[i]);
        halves[i * 4] = toHalf(whole);
        halves[i * 4 + 1] = toHalf(heights[i] - whole);
    }
    return new BufferImageSource({
        resource: halves,
        width: LAND_WIDTH,
        height: LAND_LENGTH,
        format: 'rgba16float',
        alphaMode: 'no-premultiply-alpha',
        addressMode: 'repeat',
        scaleMode: 'linear',
        autoGenerateMipmaps: true,
    });
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

const wide = new Float32Array(1);
const wideBits = new Uint32Array(wide.buffer);

/** Returns the bits of a number in 16 bits, as the GPU reads them. One too small for that is 0. */
function toHalf(value: number): number {
    wide[0] = value;
    const bits = wideBits[0];
    const sign = (bits >>> 16) & 0x8000;
    const power = ((bits >>> 23) & 0xff) - 112;
    return power <= 0 ? sign : sign | (power << 10) | ((bits >>> 13) & 0x3ff);
}
