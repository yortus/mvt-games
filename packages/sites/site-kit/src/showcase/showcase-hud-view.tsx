/** @jsxImportSource @mvtjs/pixi */

import type { Container, Text } from 'pixi.js';
import type { ValueOrGetter } from '@mvtjs/pixi';

// ---------------------------------------------------------------------------
// Bindings
// ---------------------------------------------------------------------------

export interface ShowcaseHudViewBindings {
    /** The showcase's view, in pixels. Its width may change, for a showcase that fits itself to the page. */
    readonly width: ValueOrGetter<number>;
    readonly height: number;
    /** The help to show along the bottom of the view. An empty string hides it. */
    readonly hint: () => string;
    /** How far the help is from the bottom of the view, such as to keep clear of a touch pad. Defaults to 28. */
    readonly hintBottom?: ValueOrGetter<number>;
    /** A line in the top corner, such as how many halls deep the visitor is. An empty string hides it. */
    readonly cornerLine: () => string;
}

// ---------------------------------------------------------------------------
// View
// ---------------------------------------------------------------------------

/**
 * A line of help over a showcase, such as how to play the entry in reach, and
 * a line in the corner. Help that's too long for a narrow view, such as a
 * phone's held upright, is smaller, and goes on to more lines if it must.
 */
export function ShowcaseHudView({ width, height, hint, hintBottom = 28, cornerLine }: ShowcaseHudViewBindings): Container {
    let fittedWidth = -1;
    let fittedHint = '';
    return (
        <container>
            <text
                y={() => height - (typeof hintBottom === 'function' ? hintBottom() : hintBottom)}
                anchorX={0.5}
                anchorY={1}
                style={STYLE}
                onRefresh={fitHint}
            />
            <text text={cornerLine} x={16} y={12} style={CORNER_STYLE} />
        </container>
    );

    /** Writes the help, and fits it to the view's width, as either changes. */
    function fitHint(text: Text): void {
        const viewWidth = typeof width === 'function' ? width() : width;
        const nextHint = hint();
        if (viewWidth === fittedWidth && nextHint === fittedHint) return;
        fittedWidth = viewWidth;
        fittedHint = nextHint;
        text.text = nextHint;
        text.x = viewWidth / 2;
        text.scale.set(1);
        text.style.wordWrap = false;
        const room = viewWidth - 2 * SIDE_MARGIN;
        if (text.width <= room) return;
        const scale = Math.max(SMALLEST_SCALE, room / text.width);
        text.scale.set(scale);
        text.style.wordWrap = true;
        text.style.wordWrapWidth = room / scale;
    }
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** How small the help gets before it goes on to more lines, and how far it is from the view's sides. */
const SMALLEST_SCALE = 0.6;
const SIDE_MARGIN = 12;
const STYLE = {
    fill: 0xffffff,
    fontFamily: 'system-ui, sans-serif',
    fontSize: 22,
    fontWeight: '700',
    stroke: { color: 0x000000, width: 5 },
    align: 'center',
} as const;
const CORNER_STYLE = { ...STYLE, fontSize: 18, fill: 0xdcdce8, stroke: { color: 0x000000, width: 4 } } as const;
