import { Container, Graphics } from 'pixi.js';
import { setRefresh } from '@mvtjs/pixi';

// ---------------------------------------------------------------------------
// Bindings
// ---------------------------------------------------------------------------

export interface HandViewBindings {
    readonly isShown: () => boolean;
    /** Where the hand's fingertip is. */
    readonly handX: () => number;
    readonly handY: () => number;
    readonly isPressed: () => boolean;
    /** Whether a press would use what's under the fingertip. */
    readonly isOverControl: () => boolean;
}

// ---------------------------------------------------------------------------
// View
// ---------------------------------------------------------------------------

/**
 * The visitor's hand, which points at what it would use. It's duller over
 * nothing, and it dips as it presses.
 */
export function HandView({ isShown, handX, handY, isPressed, isOverControl }: HandViewBindings): Container {
    const hand = new Graphics({ rotation: -0.2 });
    drawHand(hand, 0x2b2c30, 1.6);
    drawHand(hand, 0xffffff, 0);
    // The gaps between the folded fingers
    for (const x of [3.6, 10.2, 16.6]) hand.moveTo(x, 16).lineTo(x, 21).stroke({ color: 0x2b2c30, width: 1.2, cap: 'round' });
    // The hand is over whatever it points at, so it lets every press through
    const view = new Container({ eventMode: 'none', children: [hand] });
    setRefresh(view, () => {
        view.visible = isShown();
        view.position.set(handX(), handY());
        hand.tint = isOverControl() || isPressed() ? 0xffffff : 0xc4c0b8;
        view.scale.set(isPressed() ? 0.88 : 1);
    });
    return view;
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** Draws a pointing hand, with its fingertip at the origin, grown by `border` all round. */
function drawHand(hand: Graphics, color: number, border: number): void {
    const drawFinger = (fromX: number, fromY: number, toX: number, toY: number, width: number): void => {
        hand.moveTo(fromX, fromY).lineTo(toX, toY).stroke({ color, width: width + 2 * border, cap: 'round' });
    };
    // The pointing finger, the three folded ones, and the thumb
    drawFinger(0, 3.4, 0, 22, 6.8);
    drawFinger(7, 13.5, 7, 22, 6.4);
    drawFinger(13.4, 14.5, 13.4, 22, 6.2);
    drawFinger(19.4, 16, 19.4, 22, 5.6);
    drawFinger(-8, 18, 1, 28, 6);
    hand.roundRect(-3.4 - border, 19 - border, 25.6 + 2 * border, 17 + 2 * border, 7).fill(color);
}
