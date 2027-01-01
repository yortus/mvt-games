import { CanvasSource, Texture } from 'pixi.js';
import { createRandom } from '@mvtjs/game-kit/random';

// ---------------------------------------------------------------------------
// Factories
// ---------------------------------------------------------------------------

// Each texture is one tile, drawn from a fixed seed, which repeats across a
// floor. A texture coordinate of 1 is one metre, so `uvTransform` scales a
// tile to its size.

/** How big a tile of each texture is, in metres. */
export const STONE_TILE = 4;
export const OAK_TILE = 3.6;

/** Large pale slabs of limestone, with fine joints. */
export function createStoneTexture(): Texture {
    const random = createRandom({ seed: 2026 });
    return createTile((context, size) => {
        const slab = size / 4;
        for (let row = 0; row < 4; row++) {
            for (let column = 0; column < 4; column++) {
                const shade = random.between(-5, 5);
                context.fillStyle = `rgb(${226 + shade}, ${220 + shade}, ${208 + shade})`;
                context.fillRect(column * slab, row * slab, slab, slab);
                for (let i = 0; i < 140; i++) {
                    context.fillStyle = `rgba(120, 104, 84, ${random.between(0.01, 0.06)})`;
                    const speck = random.between(1, 5);
                    context.fillRect(column * slab + random.between(0, slab - speck), row * slab + random.between(0, slab - speck), speck, speck);
                }
                context.strokeStyle = 'rgba(128, 118, 102, 0.55)';
                context.lineWidth = 2;
                context.strokeRect(column * slab, row * slab, slab, slab);
            }
        }
    });
}

/** Pale oak boards, laid along x. */
export function createOakTexture(): Texture {
    const random = createRandom({ seed: 1863 });
    return createTile((context, size) => {
        const board = size / 20;
        for (let row = 0; row < 20; row++) {
            // Two boards to a row, whose joints wrap round the tile
            const joint = random.between(0, size);
            for (let half = 0; half < 2; half++) {
                const shade = random.between(-13, 13);
                const start = (joint + (half * size) / 2) % size;
                for (const x of [start, start - size]) {
                    context.fillStyle = `rgb(${212 + shade}, ${182 + shade}, ${141 + shade * 0.8})`;
                    context.fillRect(x, row * board, size / 2, board);
                    context.strokeStyle = 'rgba(90, 62, 36, 0.5)';
                    context.lineWidth = 1.5;
                    context.strokeRect(x, row * board, size / 2, board);
                }
            }
            for (let i = 0; i < 6; i++) {
                const y = row * board + random.between(2, board - 2);
                context.strokeStyle = `rgba(120, 82, 46, ${random.between(0.05, 0.15)})`;
                context.lineWidth = 1;
                context.beginPath();
                context.moveTo(0, y);
                context.lineTo(size, y);
                context.stroke();
            }
        }
    });
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

const TILE_PIXELS = 1024;

function createTile(draw: (context: CanvasRenderingContext2D, size: number) => void): Texture {
    const canvas = document.createElement('canvas');
    canvas.width = TILE_PIXELS;
    canvas.height = TILE_PIXELS;
    const context = canvas.getContext('2d');
    if (context === null) throw new Error('museum: a floor needs a 2D canvas');
    draw(context, TILE_PIXELS);
    return new Texture({ source: new CanvasSource({ resource: canvas, autoGenerateMipmaps: true, addressMode: 'repeat', maxAnisotropy: 8 }) });
}
