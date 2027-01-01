import { Container } from 'pixi.js';
import { listenToPointer } from '@mvtjs/game-kit/input/pixi';
import { setRefresh } from '@mvtjs/pixi';
import { createCanvasPicture, createStrokesPicture } from '../../shared';
import { BRUSHWORK_PALETTES } from '../data';
import type { BrushworkModel } from '../models';

// ---------------------------------------------------------------------------
// Bindings
// ---------------------------------------------------------------------------

export interface BrushworkViewBindings {
    /** A fixed value. The view reads nearly all of it, and a drag paints on the canvas. */
    readonly model: BrushworkModel;
    readonly width: number;
    readonly height: number;
}

// ---------------------------------------------------------------------------
// View
// ---------------------------------------------------------------------------

/** Draws the canvas, the painting's strokes, and the visitor's own on top. */
export function BrushworkView({ model, width, height }: BrushworkViewBindings): Container {
    const canvas = createCanvasPicture({ width, height });
    const painting = createStrokesPicture({ name: 'strokes', strokes: model.strokes, scale: width, brushCount: 9 });
    const visitor = createStrokesPicture({ name: 'strokes', strokes: model.visitorStrokes, scale: width, brushCount: 1 });
    const view = new Container({ children: [canvas.view, painting.view, visitor.view] });
    view.cursor = 'pointer';
    let fromX = 0;
    let fromY = 0;
    listenToPointer({
        target: view,
        onPressed: (x, y) => {
            fromX = x;
            fromY = y;
        },
        onMoved: (x, y) => {
            if (Math.hypot(x - fromX, y - fromY) < 0.045 * width) return;
            model.paint(fromX / width, fromY / width, x / width, y / width);
            fromX = x;
            fromY = y;
        },
    });
    let drawnVersion = -1;
    let drawnVisitorVersion = -1;
    setRefresh(view, () => {
        const { version, visitorVersion, visitorCount, shownCount, strength, brushSize, paletteIndex } = model;
        canvas.setColour(BRUSHWORK_PALETTES[paletteIndex].ground);
        painting.showStrokes(shownCount);
        painting.setStrength(strength);
        painting.setWidth(brushSize);
        visitor.view.visible = visitorCount > 0;
        // Each of the visitor's strokes is whole as soon as they've made it
        visitor.showStrokes(visitorCount + 1);
        visitor.setStrength(strength);
        if (version !== drawnVersion) painting.resend();
        if (visitorVersion !== drawnVisitorVersion) visitor.resend();
        drawnVersion = version;
        drawnVisitorVersion = visitorVersion;
    });
    return view;
}
