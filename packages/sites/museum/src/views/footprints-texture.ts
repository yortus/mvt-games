import { CanvasSource, Texture } from 'pixi.js';

// ---------------------------------------------------------------------------
// Factory
// ---------------------------------------------------------------------------

/** Creates a round sticker for the floor, with a pair of white footprints on it that point up. */
export function createFootprintsTexture(): Texture {
    const canvas = document.createElement('canvas');
    canvas.width = SIZE;
    canvas.height = SIZE;
    const context = canvas.getContext('2d');
    if (context === null) throw new Error('museum: a floor sticker needs a 2D canvas');
    context.scale(SIZE, SIZE);
    context.fillStyle = '#2c7f78';
    context.beginPath();
    context.arc(0.5, 0.5, 0.485, 0, 2 * Math.PI);
    context.fill();
    context.strokeStyle = '#ffffff';
    context.lineWidth = 0.012;
    context.beginPath();
    context.arc(0.5, 0.5, 0.445, 0, 2 * Math.PI);
    context.stroke();
    context.fillStyle = '#ffffff';
    for (const side of [-1, 1]) {
        context.save();
        context.translate(0.5 + side * 0.125, 0.5);
        // The toes point out a little
        context.rotate(side * 0.10);
        context.scale(side, 1);
        // The sole, which is wider on the outside, and then the heel
        context.beginPath();
        context.moveTo(-0.052, 0.075);
        context.bezierCurveTo(-0.045, 0, -0.085, -0.04, -0.078, -0.13);
        context.bezierCurveTo(-0.072, -0.235, 0.012, -0.27, 0.062, -0.175);
        context.bezierCurveTo(0.098, -0.10, 0.068, -0.01, 0.058, 0.075);
        context.closePath();
        context.fill();
        context.beginPath();
        context.moveTo(-0.053, 0.105);
        context.lineTo(0.057, 0.105);
        context.bezierCurveTo(0.068, 0.24, -0.062, 0.24, -0.053, 0.105);
        context.closePath();
        context.fill();
        context.restore();
    }
    return new Texture({ source: new CanvasSource({ resource: canvas, autoGenerateMipmaps: true, maxAnisotropy: 8 }) });
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

const SIZE = 512;
