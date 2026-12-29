import { CanvasSource, Texture } from 'pixi.js';

// ---------------------------------------------------------------------------
// Options
// ---------------------------------------------------------------------------

export interface LabelTextureOptions {
    readonly title: string;
    readonly description: string;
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
export function createLabelTexture({ title, description, width, isDark }: LabelTextureOptions): LabelTexture {
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d');
    if (context === null) throw new Error('museum: a label needs a 2D canvas');
    const lineWidth = (width - 2 * MARGIN) * PIXELS_PER_METRE;
    // Measured first, since the text decides how tall the label is. Setting a canvas's size clears its font
    context.font = titleFont();
    const titleLines = wrapLines(context, title, lineWidth);
    context.font = textFont();
    const lines = wrapLines(context, description, lineWidth);
    const height = 2 * MARGIN + titleLines.length * TITLE_LINE + TITLE_GAP + lines.length * TEXT_LINE;
    canvas.width = Math.round(width * PIXELS_PER_METRE);
    canvas.height = Math.round(height * PIXELS_PER_METRE);
    context.fillStyle = isDark ? '#1b1a22' : '#fbfaf6';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.textBaseline = 'top';
    let y = MARGIN;
    context.fillStyle = isDark ? '#f1ece0' : '#1d1d1f';
    context.font = titleFont();
    for (const line of titleLines) {
        context.fillText(line, MARGIN * PIXELS_PER_METRE, y * PIXELS_PER_METRE);
        y += TITLE_LINE;
    }
    y += TITLE_GAP;
    context.fillStyle = isDark ? '#c4bfb4' : '#36363b';
    context.font = textFont();
    for (const line of lines) {
        context.fillText(line, MARGIN * PIXELS_PER_METRE, y * PIXELS_PER_METRE);
        y += TEXT_LINE;
    }
    const texture = new Texture({ source: new CanvasSource({ resource: canvas, autoGenerateMipmaps: true, maxAnisotropy: 8 }) });
    return { texture, width, height };
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

const PIXELS_PER_METRE = 1500;
/** The letters' sizes, their lines' heights and the label's margin, in metres. */
const MARGIN = 0.045;
const TITLE_SIZE = 0.044;
const TITLE_LINE = 0.052;
const TITLE_GAP = 0.016;
const TEXT_SIZE = 0.03;
const TEXT_LINE = 0.042;

function titleFont(): string {
    return `700 ${TITLE_SIZE * PIXELS_PER_METRE}px Georgia, 'Times New Roman', serif`;
}

function textFont(): string {
    return `${TEXT_SIZE * PIXELS_PER_METRE}px system-ui, sans-serif`;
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
