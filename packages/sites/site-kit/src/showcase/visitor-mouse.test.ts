// @vitest-environment happy-dom
import { afterEach, beforeEach, expect, it } from 'vitest';
import { type VisitorMouse, createVisitorMouse } from './visitor-mouse';

// The view is 400 by 200 of the page's pixels, and each of the view's pixels covers 2 of them
let canvas: HTMLCanvasElement;
let mouse: VisitorMouse;
let isHandOut: boolean;
let useCount: number;
let looks: number[];
let pressesAhead: boolean;
let received: string[];

beforeEach(() => {
    canvas = document.createElement('canvas');
    document.body.append(canvas);
    for (const type of ['pointerdown', 'pointermove', 'pointerup'] as const) {
        canvas.addEventListener(type, (e) => received.push(`${type} ${e.clientX},${e.clientY}`));
    }
    lockTo(canvas);
    isHandOut = false;
    useCount = 0;
    looks = [];
    received = [];
    pressesAhead = false;
    startMouse();
});

/** Starts following the mouse, in place of the last one. */
function startMouse(): void {
    mouse?.destroy();
    mouse = createVisitorMouse({
        mouseCapture: { get isCaptured() { return document.pointerLockElement === canvas; } },
        isHandOut: () => isHandOut,
        pressesAhead,
        measureView: (place) => { Object.assign(place, { left: 10, top: 20, width: 400, height: 200, scale: 2 }); },
        onLooked: (x) => { looks.push(x); },
        onHandUsed: () => { useCount++; },
    });
    // The first move of a capture is skipped
    moveMouse(500);
}

afterEach(() => {
    mouse.destroy();
    canvas.remove();
});

it('looks round, and leaves the scene alone, while the hand is not out', () => {
    moveMouse(20);
    sendMouse('pointerdown');
    moveMouse(20);
    sendMouse('pointerup');
    expect(looks).toEqual([20, 20]);
    expect(received).toEqual([]);
});

it('presses what is in the middle of the view, and goes on looking round, if it presses ahead', () => {
    pressesAhead = true;
    startMouse();
    received.length = 0;
    sendMouse('pointerdown');
    expect(mouse.isAiming && mouse.isPressed).toBe(true);
    moveMouse(20);
    sendMouse('pointerup');
    expect(looks).toEqual([20]);
    expect(received).toContain('pointerdown 210,120');
    expect(received.at(-1)).toBe('pointerup 210,120');
});

it('lets go of what the hand holds where the hand is, and then aims from the middle again', () => {
    pressesAhead = true;
    startMouse();
    isHandOut = true;
    mouse.followHand();
    sendMouse('pointerdown');
    moveMouse(20);
    received.length = 0;
    isHandOut = false;
    mouse.followHand();
    expect(received).toEqual(['pointerup 230,120', 'pointermove 210,120']);
});

it('moves the hand from the middle of the view, and presses where it is', () => {
    isHandOut = true;
    mouse.followHand();
    moveMouse(20);
    sendMouse('pointerdown');
    moveMouse(20);
    sendMouse('pointerup');
    expect(looks).toEqual([]);
    expect(mouse.handX).toBe(20);
    expect(received).toContain('pointerdown 230,120');
    expect(received.at(-1)).toBe('pointerup 250,120');
    moveMouse(5000);
    expect(mouse.handX).toBe(100);
});

it('counts the hand as used once it moves further than a shake, or presses', () => {
    isHandOut = true;
    mouse.followHand();
    moveMouse(4);
    expect(useCount).toBe(0);
    sendMouse('pointerdown');
    expect(useCount).toBe(1);
    sendMouse('pointerup');
    moveMouse(40);
    expect(useCount).toBe(2);
});

it.each([
    ['the hand goes away', () => { isHandOut = false; }],
    ['the browser frees the mouse', () => { lockTo(undefined); }],
])('lets go of what it holds, and leaves it, as %s', (_, end) => {
    isHandOut = true;
    mouse.followHand();
    sendMouse('pointerdown');
    moveMouse(20);
    received.length = 0;
    end();
    mouse.followHand();
    expect(received).toEqual(['pointerup 230,120', 'pointermove -90,-80']);
    expect(mouse.isPressed).toBe(false);
});

it('shows the hand in place of a free mouse\'s cursor, only over the canvas, and leaves its events alone', () => {
    lockTo(undefined);
    isHandOut = true;
    const moveTo = (target: Element, clientX: number): void => {
        target.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, pointerType: 'mouse', clientX, clientY: 120 }));
        mouse.followHand();
    };
    received.length = 0;
    moveTo(canvas, 230);
    expect(mouse.isHandShown).toBe(true);
    expect(mouse.handX).toBe(10);
    expect(received).toEqual(['pointermove 230,120']);
    expect(looks).toEqual([]);

    moveTo(document.body, 240);
    expect(mouse.isHandShown).toBe(false);
});

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** Makes the browser say that `element` has the mouse, or that nothing has. */
function lockTo(element: Element | undefined): void {
    Object.defineProperty(document, 'pointerLockElement', { value: element, configurable: true });
}

function moveMouse(movementX: number): void {
    const e = new PointerEvent('pointermove', { bubbles: true, clientX: 7, clientY: 7 });
    Object.defineProperties(e, { movementX: { value: movementX }, movementY: { value: 0 } });
    canvas.dispatchEvent(e);
}

function sendMouse(type: 'pointerdown' | 'pointerup'): void {
    canvas.dispatchEvent(new PointerEvent(type, { bubbles: true, clientX: 7, clientY: 7, button: 0 }));
}
