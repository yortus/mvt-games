// @vitest-environment happy-dom
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { createMouseCapture, type MouseCapture } from './mouse-capture';

let lockedElement: Element | undefined;
let canvas: Element;
let onLost: () => void;
let capture: MouseCapture;

beforeEach(() => {
    lockedElement = undefined;
    Object.defineProperty(document, 'pointerLockElement', { configurable: true, get: () => lockedElement });
    document.exitPointerLock = () => changeLock(undefined);
    canvas = document.createElement('canvas');
    canvas.requestPointerLock = () => Promise.resolve();
    onLost = vi.fn();
    capture = createMouseCapture({ onLost });
});

afterEach(() => {
    capture.stop();
});

it('reports the mouse lost when the browser frees it, and not when the page does', () => {
    capture.start(canvas);
    changeLock(canvas);
    capture.stop();
    expect(capture.isCaptured).toBe(false);
    expect(onLost).not.toHaveBeenCalled();

    capture.restart();
    changeLock(canvas);
    changeLock(undefined);
    expect(capture.isCaptured).toBe(false);
    expect(onLost).toHaveBeenCalledTimes(1);
});

// A click just after a drag requests the mouse before the browser has reported the end of the drag's own lock
it('does not take the end of an earlier lock for its own', () => {
    capture.start(canvas);
    changeLock(undefined);
    expect(onLost).not.toHaveBeenCalled();
    changeLock(canvas);
    expect(capture.isCaptured).toBe(true);
});

it('can be started again after the browser refuses it', () => {
    capture.start(canvas);
    document.dispatchEvent(new Event('pointerlockerror'));
    capture.start(canvas);
    changeLock(canvas);
    expect(capture.isCaptured).toBe(true);
});

/** Locks the pointer to `element`, or frees it, and reports it as a browser does. */
function changeLock(element: Element | undefined): void {
    lockedElement = element;
    document.dispatchEvent(new Event('pointerlockchange'));
}
