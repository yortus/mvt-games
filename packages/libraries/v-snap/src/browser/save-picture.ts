import { inject } from 'vitest';
import type { CanvasImage } from './canvas-drawing';
import { toBase64, visualCommands } from './judge';
import type { VisualLabel } from '../protocol';
import { SHEET_BACKGROUND } from '../shared';
import { shaderCompiler } from './shader-compiler';

// ---------------------------------------------------------------------------
// Function
// ---------------------------------------------------------------------------

/**
 * Sends a picture to Node, which saves it, for the `draw` command. The page
 * also draws the picture's label, and that of the picture beside it, since
 * Node has nothing to draw text with.
 */
export async function savePicture(picture: {
    /** What the picture's file is named for. */
    readonly name: string;
    /** What the sheet calls the picture: its test's name, or a frame's time. */
    readonly label: string;
    /** For a frame of a filmstrip, whether it's of a chosen moment. */
    readonly isMoment?: boolean;
    readonly testId: string;
}, image: CanvasImage): Promise<void> {
    const { name, label, isMoment } = picture;
    const beside = inject('vsnapBeside');
    const maxWidth = Math.max(image.width, MIN_LABEL_WIDTH);
    await visualCommands.saveVisualPicture({
        name,
        frame: isMoment === undefined ? undefined : { label, isMoment },
        width: image.width,
        height: image.height,
        pixels: toBase64(image.pixels),
        label: drawLabel(beside === '' ? label : `${label}: now`, maxWidth),
        besideLabel: beside === '' ? undefined : drawLabel(`${label}: ${beside}`, maxWidth),
        shaderCompiler,
    }, picture.testId);
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

const LABEL_FONT = '14px sans-serif';
const LINE_HEIGHT = 18;

/** The room that a label has above a narrow picture, in pixels, so that it isn't broken after every word. */
const MIN_LABEL_WIDTH = 240;

/** Draws a test's name, on as many lines as it needs to be no wider than `maxWidth`, unless one word is wider. */
function drawLabel(text: string, maxWidth: number): VisualLabel {
    const canvas = new OffscreenCanvas(1, 1);
    const measure = getContext(canvas);
    measure.font = LABEL_FONT;
    const lines = wrapText(text, (line) => measure.measureText(line).width <= maxWidth);
    canvas.width = Math.ceil(Math.max(...lines.map((line) => measure.measureText(line).width)));
    canvas.height = lines.length * LINE_HEIGHT;
    // Setting a canvas's size resets its context.
    const ctx = getContext(canvas);
    ctx.fillStyle = `rgb(${SHEET_BACKGROUND.join(' ')})`;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.font = LABEL_FONT;
    ctx.fillStyle = 'white';
    ctx.textBaseline = 'middle';
    lines.forEach((line, i) => ctx.fillText(line, 0, (i + 0.5) * LINE_HEIGHT));
    const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height);
    return { width: canvas.width, height: canvas.height, pixels: toBase64(new Uint8Array(data.buffer)) };
}

/** Breaks text between words, into lines that fit. */
function wrapText(text: string, fits: (line: string) => boolean): string[] {
    const lines: string[] = [];
    let line = '';
    for (const word of text.split(' ')) {
        const longer = line === '' ? word : `${line} ${word}`;
        if (line !== '' && !fits(longer)) {
            lines.push(line);
            line = word;
        }
        else {
            line = longer;
        }
    }
    lines.push(line);
    return lines;
}

function getContext(canvas: OffscreenCanvas): OffscreenCanvasRenderingContext2D {
    const context = canvas.getContext('2d');
    if (context === null) throw new Error("The browser didn't return a 2D context.");
    return context;
}
