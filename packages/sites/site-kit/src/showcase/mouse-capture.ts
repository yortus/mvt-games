// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

/**
 * Captures the mouse, so that moving it looks round a scene without a button
 * held, as in a first-person game. It uses Pointer Lock, the browser's way
 * to hide the cursor and report only how far the mouse moves.
 *
 * `LookDragView` starts the capture as the visitor clicks the scene. The
 * browser ends it as they press Escape or leave the window. Your page can
 * end it too, so the cursor is free for something else, such as a menu.
 */
export interface MouseCapture {
    /** Whether the mouse is captured now. */
    readonly isCaptured: boolean;
    /**
     * Requests the mouse for `element`. Call it from a click or a key press,
     * since browsers refuse it otherwise. Chrome refuses it for about a
     * second after Escape ended the last capture, too. The mouse then stays
     * free.
     */
    readonly start: (element: Element) => void;
    /** Requests the mouse for the element that had it last, as `start` does. It does nothing if none has. */
    readonly restart: () => void;
    /** Frees the mouse. It doesn't call `onLost`. */
    readonly stop: () => void;
}

// ---------------------------------------------------------------------------
// Options
// ---------------------------------------------------------------------------

export interface MouseCaptureOptions {
    /**
     * The browser freed the mouse, because the visitor pressed Escape or left
     * the window. The browser keeps that Escape to itself, so this is where a
     * page opens its menu. It's called from the browser's event, between frames.
     */
    readonly onLost?: () => void;
}

// ---------------------------------------------------------------------------
// Factory
// ---------------------------------------------------------------------------

/** Creates a capture for a page, with the mouse free. */
export function createMouseCapture({ onLost }: MouseCaptureOptions = {}): MouseCapture {
    let element: Element | undefined;
    // Whether the mouse is requested or captured, and whether the browser has granted it
    let isWanted = false;
    let isCaptured = false;

    const capture: MouseCapture = {
        get isCaptured() {
            return isCaptured;
        },

        start(target) {
            if (isWanted || !('requestPointerLock' in target)) return;
            element = target;
            isWanted = true;
            document.addEventListener('pointerlockchange', onLockChanged);
            document.addEventListener('pointerlockerror', endCapture);
            // In Chrome the request is a promise. The events report the same, in every browser
            const request: unknown = target.requestPointerLock();
            if (request instanceof Promise) request.catch(() => {});
        },

        restart() {
            if (element !== undefined) capture.start(element);
        },

        stop() {
            if (!isWanted) return;
            const wasCaptured = isCaptured;
            endCapture();
            if (wasCaptured) document.exitPointerLock();
        },
    };
    return capture;

    function onLockChanged(): void {
        if (document.pointerLockElement === element) {
            isCaptured = true;
            return;
        }
        // Before the mouse is captured, this can only be the end of someone else's lock, such as a drag's
        if (!isCaptured) return;
        endCapture();
        onLost?.();
    }

    function endCapture(): void {
        isWanted = false;
        isCaptured = false;
        document.removeEventListener('pointerlockchange', onLockChanged);
        document.removeEventListener('pointerlockerror', endCapture);
    }
}
