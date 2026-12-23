import { describe, expect, it } from 'vitest';
import { createWheelViewModel, type WheelTurn } from './wheel-view-model';

describe('WheelViewModel', () => {
    it('zooms for a mouse\'s notch, in pixels or lines, in at a turn up and out at a turn down', () => {
        const wheel = createWheelViewModel();
        const up = wheel.readTurn(turn({ deltaY: -100, wheelDeltaY: 120, timeMs: 0 }));
        const down = wheel.readTurn(turn({ deltaY: 3, deltaMode: 1, wheelDeltaY: undefined, timeMs: 1000 }));
        expect(up.kind === 'zoom' && up.factor > 1).toBe(true);
        expect(down.kind === 'zoom' && down.factor < 1).toBe(true);
    });

    it('pans for a touchpad\'s scroll, and keeps panning for the rest of the stream, even a turn that looks like a notch', () => {
        const wheel = createWheelViewModel();
        expect(wheel.readTurn(turn({ deltaX: 2, deltaY: 7, wheelDeltaY: -21, timeMs: 0 }))).toEqual({ kind: 'pan', deltaX: -2, deltaY: -7 });
        expect(wheel.readTurn(turn({ deltaY: 40, wheelDeltaY: -120, timeMs: 16 })).kind).toBe('pan');
        // After a pause, a notch zooms again
        expect(wheel.readTurn(turn({ deltaY: 100, wheelDeltaY: -120, timeMs: 1000 })).kind).toBe('zoom');
    });

    it('zooms for a pinch, the wheel with Ctrl held, a little each turn', () => {
        const wheel = createWheelViewModel();
        const pinch = wheel.readTurn(turn({ deltaY: -4, isZoomKeyHeld: true, timeMs: 0 }));
        const notch = wheel.readTurn(turn({ deltaY: -100, isZoomKeyHeld: true, timeMs: 1000 }));
        expect(pinch.kind === 'zoom' && pinch.factor > 1.04 && pinch.factor < 1.06).toBe(true);
        expect(notch).toEqual({ kind: 'zoom', factor: 1.25 });
    });
});

function turn(values: Partial<WheelTurn>): WheelTurn {
    return { deltaX: 0, deltaY: 0, deltaMode: 0, isZoomKeyHeld: false, wheelDeltaY: undefined, timeMs: 0, ...values };
}
