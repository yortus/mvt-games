import { CanvasSource, Texture } from 'pixi.js';
import { SIGN_FONT } from '../fonts';

// ---------------------------------------------------------------------------
// Options
// ---------------------------------------------------------------------------

export interface LettersTextureOptions {
    readonly text: string;
    /** How tall the letters are, from the foot of one line to the next, in metres. */
    readonly size: number;
}

/** A line of letters with nothing behind them, and the picture's size, in metres. */
export interface LettersTexture {
    readonly texture: Texture;
    readonly width: number;
    readonly height: number;
}

// ---------------------------------------------------------------------------
// Factory
// ---------------------------------------------------------------------------

/** Creates a line of dark letters, to fix to a wall as if each were cut out of slate. */
export function createLettersTexture({ text, size }: LettersTextureOptions): LettersTexture {
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d');
    if (context === null) throw new Error('museum: a sign needs a 2D canvas');
    const font = `${LETTER_PIXELS}px ${SIGN_FONT}`;
    const letterSpacing = `${LETTER_PIXELS * 0.03}px`;
    context.font = font;
    context.letterSpacing = letterSpacing;
    canvas.width = Math.ceil(context.measureText(text).width + LETTER_PIXELS * 0.2);
    canvas.height = Math.ceil(LETTER_PIXELS * 1.3);
    // Setting a canvas's size clears its settings
    context.font = font;
    context.letterSpacing = letterSpacing;
    context.textBaseline = 'middle';
    context.fillStyle = '#33353a';
    context.fillText(text, LETTER_PIXELS * 0.13, canvas.height / 2);
    const texture = new Texture({ source: new CanvasSource({ resource: canvas, autoGenerateMipmaps: true, maxAnisotropy: 8 }) });
    return { texture, width: (canvas.width / LETTER_PIXELS) * size, height: (canvas.height / LETTER_PIXELS) * size };
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

const LETTER_PIXELS = 160;
