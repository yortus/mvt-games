/** @jsxImportSource @mvtjs/pixi */

import type { Container, Graphics, Text } from 'pixi.js';
import { TEXT_FONT } from '../fonts';

// ---------------------------------------------------------------------------
// Bindings
// ---------------------------------------------------------------------------

export interface HelpViewBindings {
    /** The help to show. An empty string hides it. */
    readonly help: () => string;
    /** The museum's view, in its own pixels. */
    readonly viewWidth: () => number;
    readonly viewHeight: number;
    /** How many of the page's pixels one of the view's pixels covers, along each side. The help is the same size on the page, however big the view is. */
    readonly pageScale: () => number;
    /** Whether a touch pad covers the bottom left corner, so that the help must keep clear of it. */
    readonly hasTouchPad: boolean;
}

// ---------------------------------------------------------------------------
// View
// ---------------------------------------------------------------------------

/**
 * A few words of help in the bottom right corner, small enough to leave the
 * visitor in the museum. They're light on a dark, see-through plate, which
 * shows up against a white wall without lighting a dark gallery. They fade
 * in and out.
 */
export function HelpView({ help, viewWidth, viewHeight, pageScale, hasTouchPad }: HelpViewBindings): Container {
    // Presentation state: the help on show, which fades out before the next fades in
    let shownHelp = help();
    let strength = shownHelp === '' ? 0 : 1;
    // What was drawn last
    let drawnHelp = '';
    let drawnWidth = 0;
    let drawnScale = 0;
    let plate: Graphics;
    let words: Text;
    return (
        <container onUpdate={update} onRefresh={refresh} alpha={() => strength} visible={() => strength > 0}>
            <graphics ref={(each) => { plate = each; }} />
            <text ref={holdWords} style={STYLE} />
        </container>
    );

    function holdWords(text: Text): void {
        words = text;
        // Small words blur if they fall between the screen's pixels
        words.roundPixels = true;
    }

    function update(deltaMs: number): void {
        const nextHelp = help();
        const change = deltaMs / FADE_MS;
        if (nextHelp === shownHelp) strength = nextHelp === '' ? 0 : Math.min(1, strength + change);
        else {
            strength = Math.max(0, strength - change);
            if (strength === 0) shownHelp = nextHelp;
        }
    }

    function refresh(): void {
        const width = viewWidth();
        const scale = pageScale();
        if (shownHelp === drawnHelp && width === drawnWidth && scale === drawnScale) return;
        drawnHelp = shownHelp;
        drawnWidth = width;
        drawnScale = scale;
        if (shownHelp === '') return;
        // Every size is in the page's pixels, so it's divided by the scale to be in the view's
        const room = width * scale - (hasTouchPad ? PAD_WIDTH : MARGIN) - MARGIN - 2 * PADDING_X;
        words.style.fontSize = FONT_SIZE / scale;
        words.style.lineHeight = LINE_HEIGHT / scale;
        words.style.wordWrapWidth = Math.min(WIDEST, room) / scale;
        words.text = shownHelp;
        const plateWidth = words.width + (2 * PADDING_X) / scale;
        const plateHeight = words.height + (2 * PADDING_Y) / scale;
        const x = width - MARGIN / scale - plateWidth;
        const y = viewHeight - MARGIN / scale - plateHeight;
        words.position.set(x + PADDING_X / scale, y + PADDING_Y / scale);
        plate.clear().roundRect(x, y, plateWidth, plateHeight, CORNER / scale).fill({ color: PLATE_COLOUR, alpha: PLATE_ALPHA });
    }
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

// Sizes in the page's pixels. The margin is the same as that of the page's buttons
const MARGIN = 12;
const PADDING_X = 10;
const PADDING_Y = 6;
const CORNER = 4;
const FONT_SIZE = 14;
const LINE_HEIGHT = 20;
/** How long a line gets before it goes on to the next. */
const WIDEST = 300;
/** How much of the view's width the touch pad covers, with some space beside it. */
const PAD_WIDTH = 150;
const FADE_MS = 250;
const PLATE_COLOUR = 0x1e1d1b;
const PLATE_ALPHA = 0.5;
const STYLE = { fontFamily: TEXT_FONT, fill: 0xf4f1ea, wordWrap: true } as const;
