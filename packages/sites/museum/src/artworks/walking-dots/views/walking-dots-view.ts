import { Container, Graphics } from 'pixi.js';
import { listenToPointer } from '@mvtjs/game-kit/input/pixi';
import { setRefresh } from '@mvtjs/pixi';
import type { WalkingDotsModel } from '../models';
import { JOINT_COUNT } from '../models';

// ---------------------------------------------------------------------------
// Bindings
// ---------------------------------------------------------------------------

export interface WalkingDotsViewBindings {
    /** A fixed value. The view reads all of it, and a drag turns the walker. */
    readonly model: WalkingDotsModel;
    /** The picture is square. */
    readonly size: number;
}

// ---------------------------------------------------------------------------
// View
// ---------------------------------------------------------------------------

/** Draws each light as a dot in the dark, and nothing else. They're all the same size, since a nearer one that was bigger would be a clue. */
export function WalkingDotsView({ model, size }: WalkingDotsViewBindings): Container {
    const dots = Array.from({ length: JOINT_COUNT }, () => new Graphics().circle(0, 0, size * 0.0125).fill(0xfff4dc));
    const view = new Container({ children: [new Graphics().rect(0, 0, size, size).fill(0x0c0d12), ...dots] });
    view.cursor = 'grab';
    const walkerSize = size * 0.8;
    let lastX = 0;
    listenToPointer({
        target: view,
        onPressed: (x) => {
            model.hold();
            lastX = x;
        },
        onMoved: (x) => {
            // A drag across the whole picture turns them half way round
            model.turnBy(((lastX - x) / size) * Math.PI);
            lastX = x;
        },
        onReleased: model.release,
    });
    setRefresh(view, () => {
        for (let i = 0; i < dots.length; i++) dots[i].position.set(size / 2 + model.dots[i * 3] * walkerSize, size / 2 - model.dots[i * 3 + 1] * walkerSize);
    });
    return view;
}
