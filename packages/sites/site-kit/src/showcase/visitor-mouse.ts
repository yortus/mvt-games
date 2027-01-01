import './visitor-mouse.css';
import type { MouseCapture } from './mouse-capture';

// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

/**
 * What the visitor's mouse does. While it's captured, moving it looks round.
 * While the visitor's hand is out, as for as long as they hold a key, the
 * mouse moves the hand instead, and the view stays still. A press then uses
 * whatever is under the hand, such as a slider.
 *
 * A captured mouse has no cursor, so the hand sends the canvas ordinary
 * pointer events from where it is, in place of the mouse's own. A button or
 * a slider in the scene receives them as it would a cursor's. While the hand
 * isn't out, the scene receives nothing, unless the mouse `pressesAhead`.
 * A press then uses whatever is in the middle of the view. The mouse goes
 * on looking round meanwhile, so looking to the side drags a slider along.
 *
 * A free mouse has a cursor, and its events are left alone. The hand then
 * takes the place of the cursor over the canvas, so it looks the same
 * whether the mouse is captured or not.
 */
export interface VisitorMouse {
    /** Whether a press would use what's in the middle of the view, so there's a mark to draw there. */
    readonly isAiming: boolean;
    /** Whether there's a hand to draw. There isn't while a free mouse is off the canvas, such as over one of the page's own buttons. */
    readonly isHandShown: boolean;
    /** How far the hand is from the middle of the view, in the view's pixels. A captured mouse's hand comes out in the middle. */
    readonly handX: number;
    readonly handY: number;
    /** Whether the hand is pressing, or the mouse is, while it aims. */
    readonly isPressed: boolean;
    /** Whether the hand is over something that a press would use. It's where a cursor would change its shape. */
    readonly isOverControl: boolean;
    /**
     * Follows the hand as it comes out and goes away, and what's under it,
     * which changes as the visitor walks. Call it once a frame, between
     * frames.
     */
    readonly followHand: () => void;
    readonly destroy: () => void;
}

// ---------------------------------------------------------------------------
// Options
// ---------------------------------------------------------------------------

export interface VisitorMouseOptions {
    readonly mouseCapture: Pick<MouseCapture, 'isCaptured'>;
    /** Whether the visitor's hand is out. */
    readonly isHandOut: () => boolean;
    /** Whether a press uses what's in the middle of the view, while a captured mouse looks round. Defaults to false. */
    readonly pressesAhead?: boolean;
    /** Measures where the view is on the page, and writes it to `place`. */
    readonly measureView: (place: ViewPlace) => void;
    /** The mouse moved this far, in the page's pixels, to look round. */
    readonly onLooked: (x: number, y: number) => void;
    /** The visitor pressed with their hand, or moved it further than a hand shakes. It may be called many times while the hand is out. */
    readonly onHandUsed?: () => void;
}

/** Where the view is on the page, in the page's pixels. */
export interface ViewPlace {
    left: number;
    top: number;
    width: number;
    height: number;
    /** How many of the page's pixels one of the view's pixels covers. */
    scale: number;
}

// ---------------------------------------------------------------------------
// Factory
// ---------------------------------------------------------------------------

/** Starts following the mouse. */
export function createVisitorMouse({ mouseCapture, isHandOut, pressesAhead = false, measureView, onLooked, onHandUsed }: VisitorMouseOptions): VisitorMouse {
    const place: ViewPlace = { left: 0, top: 0, width: 0, height: 0, scale: 1 };
    let handX = 0;
    let handY = 0;
    // Where the hand came out, once it has
    let isOut = false;
    let outX = 0;
    let outY = 0;
    let isPressed = false;
    let isOverControl = false;
    // Whether a captured mouse's hand was out when last followed, and whether the scene had its events then, from the hand or from the middle of the view
    let wasHandOut = false;
    let isInScene = false;
    // Where a free mouse's cursor is on the page, or would be, and whether it's over the canvas, and pressed
    let cursorX = 0;
    let cursorY = 0;
    let isCursorOnCanvas = false;
    let isCursorPressed = false;
    // The canvas that has the mouse, and the mouse's id in its own events
    let canvas: HTMLElement | undefined;
    let pointerId = 1;
    // Whether an event is one of the hand's, on its way to the canvas
    let isSending = false;
    // Each capture's first move is skipped, since some browsers report a jump in it
    let isFollowing = false;

    // On the way down, so the mouse's own event never reaches the canvas, where it would be at the hidden cursor
    window.addEventListener('pointermove', onMouseMoved, true);
    window.addEventListener('pointerdown', onMousePressed, true);
    window.addEventListener('pointerup', onMouseReleased, true);
    window.addEventListener('pointerout', onCursorOut, true);
    document.addEventListener('pointerlockchange', followHand);

    return {
        get isAiming() {
            return pressesAhead && mouseCapture.isCaptured && !isHandOut();
        },
        get isHandShown() {
            return isHandOut() && (mouseCapture.isCaptured || isCursorOnCanvas);
        },
        get handX() {
            return handX;
        },
        get handY() {
            return handY;
        },
        get isPressed() {
            return isPressed || isCursorPressed;
        },
        get isOverControl() {
            return isOverControl;
        },
        followHand,
        destroy() {
            window.removeEventListener('pointermove', onMouseMoved, true);
            window.removeEventListener('pointerdown', onMousePressed, true);
            window.removeEventListener('pointerup', onMouseReleased, true);
            window.removeEventListener('pointerout', onCursorOut, true);
            document.removeEventListener('pointerlockchange', followHand);
            canvas?.classList.remove(HAND_CLASS);
        },
    };

    function onMouseMoved(e: PointerEvent): void {
        if (isSending) return;
        if (!mouseCapture.isCaptured) {
            isFollowing = false;
            followCursor(e);
            return;
        }
        replace(e);
        if (!isFollowing) {
            isFollowing = true;
            return;
        }
        followHand();
        if (!wasHandOut) {
            onLooked(e.movementX, e.movementY);
            return;
        }
        measureView(place);
        // The hand stays in the view, so it can't be lost past the edge
        const reachX = place.width / place.scale / 2;
        const reachY = place.height / place.scale / 2;
        handX = Math.max(-reachX, Math.min(reachX, handX + e.movementX / place.scale));
        handY = Math.max(-reachY, Math.min(reachY, handY + e.movementY / place.scale));
        sendFromHand('pointermove', -1);
        reportUse();
    }

    function onMousePressed(e: PointerEvent): void {
        if (isSending) return;
        if (!mouseCapture.isCaptured) {
            followCursor(e);
            return;
        }
        replace(e);
        followHand();
        if (!isInScene || e.button !== 0) return;
        isPressed = true;
        sendFromHand('pointerdown', 0);
        reportUse();
    }

    function onMouseReleased(e: PointerEvent): void {
        if (isSending) return;
        if (!mouseCapture.isCaptured) {
            followCursor(e);
            return;
        }
        replace(e);
        release();
    }

    /** Notes where a free mouse's cursor is. A finger has no cursor. */
    function followCursor(e: PointerEvent): void {
        isCursorOnCanvas = e.pointerType === 'mouse' && e.target instanceof HTMLCanvasElement;
        isCursorPressed = isCursorOnCanvas && (e.buttons & 1) !== 0;
        if (!isCursorOnCanvas) return;
        canvas = e.target as HTMLCanvasElement;
        cursorX = e.clientX;
        cursorY = e.clientY;
        followHand();
        reportUse();
    }

    /** Reports that the hand has done something, if it has. */
    function reportUse(): void {
        if (isOut && (isPressed || isCursorPressed || Math.hypot(handX - outX, handY - outY) > HAND_SLOP)) onHandUsed?.();
    }

    /** Notes that the cursor has left the window, where it sends no more moves. */
    function onCursorOut(e: PointerEvent): void {
        if (e.relatedTarget === null && !isSending && !mouseCapture.isCaptured) isCursorOnCanvas = false;
    }

    function followHand(): void {
        if (mouseCapture.isCaptured && (pressesAhead || isHandOut())) followCapturedMouse();
        else {
            if (isInScene) leaveScene();
            followCursorHand();
        }
        const wasOut = isOut;
        isOut = isHandOut();
        if (!isOut || wasOut) return;
        outX = handX;
        outY = handY;
    }

    /** Keeps the scene's pointer where the hand is, or in the middle of the view. The hand comes out there, and goes back there. */
    function followCapturedMouse(): void {
        const isOutNow = isHandOut();
        if (isOutNow !== wasHandOut) {
            // What the hand held stays where the hand left it
            if (wasHandOut) release();
            wasHandOut = isOutNow;
            handX = 0;
            handY = 0;
        }
        isInScene = true;
        sendFromHand('pointermove', -1);
    }

    /** Lets go of whatever is held, and leaves whatever the pointer is over, which is then no longer lit. */
    function leaveScene(): void {
        release();
        wasHandOut = false;
        isInScene = false;
        measureView(place);
        send('pointermove', -1, place.left - OFF_VIEW, place.top - OFF_VIEW);
        isOverControl = false;
    }

    /** Puts the hand where a free mouse's cursor is, and hides the cursor while the hand is out. */
    function followCursorHand(): void {
        const isInPlaceOfCursor = !mouseCapture.isCaptured && isHandOut();
        canvas?.classList.toggle(HAND_CLASS, isInPlaceOfCursor);
        if (!isInPlaceOfCursor || canvas === undefined) return;
        measureView(place);
        handX = (cursorX - place.left - place.width / 2) / place.scale;
        handY = (cursorY - place.top - place.height / 2) / place.scale;
        isOverControl = hasControlCursor(canvas);
    }

    function release(): void {
        if (!isPressed) return;
        isPressed = false;
        sendFromHand('pointerup', 0);
    }

    /** Keeps the mouse's own event from the canvas, and notes whose it is. */
    function replace(e: PointerEvent): void {
        e.stopImmediatePropagation();
        pointerId = e.pointerId;
        // It stays where it was captured, and the cursor shows there again once the mouse is free
        cursorX = e.clientX;
        cursorY = e.clientY;
        isCursorOnCanvas = true;
    }

    function sendFromHand(type: string, button: number): void {
        measureView(place);
        send(type, button, place.left + place.width / 2 + handX * place.scale, place.top + place.height / 2 + handY * place.scale);
    }

    /** Sends the canvas a pointer event at a place on the page. */
    function send(type: string, button: number, clientX: number, clientY: number): void {
        const { pointerLockElement } = document;
        // The mouse may just have been freed, with something still held on the canvas that had it
        if (pointerLockElement instanceof HTMLElement) canvas = pointerLockElement;
        if (canvas === undefined) return;
        isSending = true;
        try {
            canvas.dispatchEvent(new PointerEvent(type, {
                bubbles: true,
                cancelable: true,
                composed: true,
                clientX,
                clientY,
                pointerId,
                pointerType: 'mouse',
                isPrimary: true,
                button,
                buttons: isPressed ? 1 : 0,
            }));
        }
        finally {
            isSending = false;
        }
        isOverControl = hasControlCursor(canvas);
    }
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** The cursors that show where there's nothing to press. */
const PLAIN_CURSORS: ReadonlySet<string> = new Set(['', 'auto', 'default', 'inherit', 'none']);
/** The class that hides the canvas's cursor, for the hand to take its place. */
const HAND_CLASS = 'has-visitor-hand';
/** How far the hand can move, in the view's pixels, and not count as used. */
const HAND_SLOP = 6;
/** How far past the view's corner a move is sent, to leave whatever the hand was over. */
const OFF_VIEW = 100;

/** Whether Pixi has set a cursor that means something can be pressed. It sets one even while nobody can see it. */
function hasControlCursor(canvas: HTMLElement): boolean {
    return !PLAIN_CURSORS.has(canvas.style.cursor);
}
