import { CanvasSource, Texture } from 'pixi.js';
import { isHandheldDevice } from '@mvtjs/game-kit/device';
import { SIGN_FONT, TEXT_FONT } from '../fonts';

// ---------------------------------------------------------------------------
// Options
// ---------------------------------------------------------------------------

export interface LabelTextureOptions {
    readonly title: string;
    readonly description: string;
    /** Lines in small letters under the title, such as who made a work, and at the foot of the label, such as whose photo it is. */
    readonly underTitle?: readonly string[];
    readonly atFoot?: string;
    /** How wide the label is, in metres. */
    readonly width: number;
    /** Whether the label is a dark card with pale letters, for a dark room. */
    readonly isDark: boolean;
}

/** A label's picture, and its size on the wall, in metres. A longer description makes a taller label. */
export interface LabelTexture {
    readonly texture: Texture;
    readonly width: number;
    readonly height: number;
}

// ---------------------------------------------------------------------------
// Factory
// ---------------------------------------------------------------------------

/** Creates a label: its title in bold, and its description under it, wrapped to fit. */
export function createLabelTexture({ title, description, underTitle = [], atFoot, width, isDark }: LabelTextureOptions): LabelTexture {
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d');
    if (context === null) throw new Error('museum: a label needs a 2D canvas');
    const lineWidth = (width - 2 * MARGIN) * PIXELS_PER_METRE;
    // Measured first, since the text decides how tall the label is. Setting a canvas's size clears its font
    context.font = titleFont();
    const titleLines = wrapLines(context, title, lineWidth);
    context.font = textFont();
    const lines = wrapLines(context, description, lineWidth);
    context.font = smallFont();
    const smallLines = underTitle.flatMap((line) => wrapLines(context, line, lineWidth));
    const footLines = atFoot === undefined ? [] : wrapLines(context, atFoot, lineWidth);
    const smallGaps = (smallLines.length > 0 ? TITLE_GAP : 0) + (footLines.length > 0 ? TITLE_GAP : 0);
    const height = 2 * MARGIN + titleLines.length * TITLE_LINE + TITLE_GAP + lines.length * TEXT_LINE + (smallLines.length + footLines.length) * SMALL_LINE + smallGaps;
    canvas.width = Math.round(width * PIXELS_PER_METRE);
    canvas.height = Math.round(height * PIXELS_PER_METRE);
    context.fillStyle = isDark ? '#1b1a22' : '#fbfaf6';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.textBaseline = 'top';
    let y = MARGIN;
    context.font = titleFont();
    writeLines(titleLines, isDark ? '#f1ece0' : '#1d1d1f', TITLE_LINE);
    context.font = smallFont();
    writeLines(smallLines, isDark ? '#c4bfb4' : '#36363b', SMALL_LINE);
    context.font = textFont();
    writeLines(lines, isDark ? '#c4bfb4' : '#36363b', TEXT_LINE);
    context.font = smallFont();
    writeLines(footLines, isDark ? '#a09b91' : '#66666c', SMALL_LINE);
    const texture = new Texture({ source: new CanvasSource({ resource: canvas, autoGenerateMipmaps: true, maxAnisotropy: 8 }) });
    return { texture, width, height };

    /** Writes some lines, and leaves a gap after them. */
    function writeLines(some: readonly string[], colour: string, lineHeight: number): void {
        if (context === null || some.length === 0) return;
        context.fillStyle = colour;
        for (const line of some) {
            context.fillText(line, MARGIN * PIXELS_PER_METRE, y * PIXELS_PER_METRE);
            y += lineHeight;
        }
        y += TITLE_GAP;
    }
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** How sharp a label is. A phone's screen shows fewer pixels of one, and has less memory to keep them all in. */
const PIXELS_PER_METRE = isHandheldDevice() ? 1000 : 1500;
/** The letters' sizes, their lines' heights and the label's margin, in metres. */
const MARGIN = 0.045;
const TITLE_SIZE = 0.044;
const TITLE_LINE = 0.052;
const TITLE_GAP = 0.016;
const TEXT_SIZE = 0.03;
const TEXT_LINE = 0.042;
const SMALL_SIZE = 0.023;
const SMALL_LINE = 0.031;

function titleFont(): string {
    return `${TITLE_SIZE * PIXELS_PER_METRE}px ${SIGN_FONT}`;
}

function smallFont(): string {
    return `${SMALL_SIZE * PIXELS_PER_METRE}px ${TEXT_FONT}`;
}

function textFont(): string {
    return `${TEXT_SIZE * PIXELS_PER_METRE}px ${TEXT_FONT}`;
}

/** Splits `text` into lines no wider than `width` pixels, at spaces, in the canvas's current font. */
function wrapLines(context: CanvasRenderingContext2D, text: string, width: number): string[] {
    const lines: string[] = [];
    let line = '';
    for (const word of text.split(' ')) {
        const next = line === '' ? word : `${line} ${word}`;
        if (context.measureText(next).width > width && line !== '') {
            lines.push(line);
            line = word;
        }
        else line = next;
    }
    if (line !== '') lines.push(line);
    return lines;
}
