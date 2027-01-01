import { Container } from 'pixi.js';
import { setRefresh } from '@mvtjs/pixi';
import { createCanvasPicture, createStrokesPicture } from '../../shared';
import { SEASONS } from '../data';
import type { LandscapeModel } from '../models';

// ---------------------------------------------------------------------------
// Bindings
// ---------------------------------------------------------------------------

export interface LandscapeViewBindings {
    /** A fixed value, whose strokes the view draws. */
    readonly model: LandscapeModel;
    readonly width: number;
    readonly height: number;
}

// ---------------------------------------------------------------------------
// View
// ---------------------------------------------------------------------------

/** Draws the canvas, and as many of the strokes as are painted. */
export function LandscapeView({ model, width, height }: LandscapeViewBindings): Container {
    const canvas = createCanvasPicture({ width, height });
    const painting = createStrokesPicture({ name: 'strokes', strokes: model.strokes, scale: height, brushCount: 9 });
    const view = new Container({ children: [canvas.view, painting.view] });
    let drawnVersion = -1;
    setRefresh(view, () => {
        const { version, seasonIndex, shownCount, strength } = model;
        canvas.setColour(SEASONS[seasonIndex].ground);
        painting.showStrokes(shownCount);
        painting.setStrength(strength);
        if (version !== drawnVersion) painting.resend();
        drawnVersion = version;
    });
    return view;
}
