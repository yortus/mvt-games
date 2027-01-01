import { CanvasSource, Texture } from 'pixi.js';
import { TEXT_FONT } from '../fonts';

// ---------------------------------------------------------------------------
// Options
// ---------------------------------------------------------------------------

export interface LinkPlateTextureOptions {
    readonly text: string;
    /** The plate's size, in metres. */
    readonly width: number;
    readonly height: number;
    /** Whether it's a dark plate with pale letters, for a dark room. */
    readonly isDark: boolean;
}

// ---------------------------------------------------------------------------
// Factory
// ---------------------------------------------------------------------------

/** Creates the face of a plate that copies a link: two links of a chain, and a few words. */
export function createLinkPlateTexture({ text, width, height, isDark }: LinkPlateTextureOptions): Texture {
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(width * PIXELS_PER_METRE);
    canvas.height = Math.round(height * PIXELS_PER_METRE);
    const context = canvas.getContext('2d');
    if (context === null) throw new Error('museum: a plate needs a 2D canvas');
    const ink = isDark ? '#d8d3c7' : '#fbfaf6';
    context.fillStyle = isDark ? '#2a2934' : '#33353a';
    context.fillRect(0, 0, canvas.width, canvas.height);
    // The chain, in a square at the left
    const middle = canvas.height / 2;
    const size = canvas.height * 0.15;
    context.save();
    context.translate(canvas.height * 0.52, middle);
    context.rotate(-Math.PI / 4);
    context.strokeStyle = ink;
    context.lineWidth = canvas.height * 0.055;
    for (const side of [-1, 1]) {
        context.beginPath();
        context.roundRect(side * size * 0.8 - size, -size * 0.55, size * 2, size * 1.1, size * 0.55);
        context.stroke();
    }
    context.restore();
    context.fillStyle = ink;
    context.font = `${canvas.height * 0.4}px ${TEXT_FONT}`;
    context.textBaseline = 'middle';
    context.fillText(text, canvas.height, middle * 1.04, canvas.width - canvas.height * 1.25);
    return new Texture({ source: new CanvasSource({ resource: canvas, autoGenerateMipmaps: true, maxAnisotropy: 8 }) });
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

const PIXELS_PER_METRE = 1200;
