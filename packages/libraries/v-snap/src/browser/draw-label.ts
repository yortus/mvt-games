import { toBase64 } from './judge';
import type { VisualLabel } from '../protocol';
import { SHEET_BACKGROUND } from '../shared';

// ---------------------------------------------------------------------------
// Function
// ---------------------------------------------------------------------------

/**
 * Draws a picture's label for a sheet, on as many lines as it needs to fit the
 * picture's width. The page draws it, since Node has nothing to draw text with.
 */
export function drawLabel(text: string, pictureWidth: number): VisualLabel {
    const maxWidth = Math.max(pictureWidth, MIN_LABEL_WIDTH);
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

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

const LABEL_FONT = '14px sans-serif';
const LINE_HEIGHT = 18;

/** The room that a label has above a narrow picture, in pixels, so that it isn't broken after every word. */
const MIN_LABEL_WIDTH = 240;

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
