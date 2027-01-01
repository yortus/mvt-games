import { Graphics } from 'pixi.js';
import { setRefresh } from '@mvtjs/pixi';

// ---------------------------------------------------------------------------
// Bindings
// ---------------------------------------------------------------------------

export interface AimViewBindings {
    readonly isShown: () => boolean;
    readonly x: () => number;
    readonly y: () => number;
    readonly isPressed: () => boolean;
    /** Whether a press would use what's under the dot. */
    readonly isOverControl: () => boolean;
}

// ---------------------------------------------------------------------------
// View
// ---------------------------------------------------------------------------

/**
 * The dot in the middle of the view, which shows where the visitor looks while
 * the cursor is hidden. A ring opens round it over something that a press
 * would use, and closes a little as it's pressed.
 */
export function AimView({ isShown, x, y, isPressed, isOverControl }: AimViewBindings): Graphics {
    const aim = new Graphics({ eventMode: 'none' });
    let drawnRadius = -1;
    setRefresh(aim, () => {
        aim.visible = isShown();
        aim.position.set(x(), y());
        const radius = isOverControl() || isPressed() ? (isPressed() ? PRESSED_RING : RING) : 0;
        if (radius === drawnRadius) return;
        drawnRadius = radius;
        aim.clear().circle(0, 0, DOT).fill({ color: 0xffffff, alpha: 0.9 }).stroke({ color: 0x000000, alpha: 0.5, width: 1.5 });
        if (radius === 0) return;
        aim.circle(0, 0, radius).stroke({ color: 0x000000, alpha: 0.5, width: 4 }).circle(0, 0, radius).stroke({ color: 0xffffff, width: 2 });
    });
    return aim;
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** The dot's radius, and the ring's, in the view's pixels. */
const DOT = 3;
const RING = 10;
const PRESSED_RING = 7;
