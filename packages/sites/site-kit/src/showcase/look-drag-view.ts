import { Container, type FederatedPointerEvent, Point, Rectangle } from 'pixi.js';
import { setRefresh, type ValueOrGetter } from '@mvtjs/pixi';
import { listenToPointer } from '@mvtjs/game-kit/input/pixi';
import { AimView } from './aim-view';
import { HandView } from './hand-view';
import type { MouseCapture } from './mouse-capture';
import { createVisitorMouse, type VisitorMouse } from './visitor-mouse';

// ---------------------------------------------------------------------------
// Bindings
// ---------------------------------------------------------------------------

export interface LookDragViewBindings {
    /**
     * What the visitor looks round in, such as the showcase's 3D scene, which
     * this holds. A press on it turns the view, unless something in it stops
     * the press for itself, such as a screen that receives pointer events.
     */
    readonly scene: Container;
    /** The showcase's view, in pixels, which this covers. Its width may change, for a showcase that fits itself to the page. */
    readonly width: ValueOrGetter<number>;
    readonly height: number;
    /** How far a drag of one pixel across the view turns the view, in radians. */
    readonly radiansPerPixel: ValueOrGetter<number>;
    /** The visitor dragged sideways, to look right by `radians`, or left for less than 0. */
    readonly onTurned: (radians: number) => void;
    /** The visitor dragged up or down, to look up by `radians`, or down for less than 0. */
    readonly onTilted: (radians: number) => void;
    /**
     * The page's overlay over the view (`PixiStartBase.overlay`), if the
     * showcase lays entries that draw with the DOM on it. A press there with
     * a mouse button other than the primary drags the view round too, and the
     * overlay doesn't show the browser's context menu. A `mouseCapture` needs
     * it as well, to find where the view is on the page.
     */
    readonly overlay?: HTMLElement;
    /**
     * Whether the visitor can look round now. While they can't, such as while
     * they're stepped up to something, a press on the scene does nothing.
     * Defaults to true.
     */
    readonly canLook?: () => boolean;
    /**
     * Captures the mouse as the visitor clicks the scene, so that moving it
     * looks round with no button held. A press that moves still drags.
     * Without it, a click on the scene does nothing.
     */
    readonly mouseCapture?: MouseCapture;
    /**
     * Whether the visitor's hand is out, such as while they hold a key. A
     * captured mouse then moves the hand, which uses the buttons and sliders
     * in the scene, and the view stays still. With a free mouse, the hand
     * takes the cursor's place. Needs a `mouseCapture`. Defaults to false.
     */
    readonly isHandOut?: () => boolean;
    /**
     * Whether a press of the primary button uses what's in the middle of the
     * view, while a captured mouse looks round. The mouse goes on looking
     * round as the press is held, so looking to the side drags a slider
     * along. The view shows a dot in its middle to aim with. Needs a
     * `mouseCapture`. Read once. Defaults to false.
     */
    readonly pressesAhead?: boolean;
    /** The visitor pressed with their hand, or moved it. It may be called many times while the hand is out. */
    readonly onHandUsed?: () => void;
}

// ---------------------------------------------------------------------------
// View
// ---------------------------------------------------------------------------

/**
 * Looks round as the visitor drags across a showcase's view, with a mouse or a
 * finger. A drag to the right looks right, and a drag up looks up, as in a
 * game played with a mouse. It holds the scene. It draws only the
 * visitor's hand, while that's out, and the dot that they aim with. Each press on the scene bubbles up to it, as
 * Pixi's events do. A press that something in the scene stops on its way
 * never arrives. Its relays fire from the browser's pointer events, between
 * frames.
 *
 * The primary button drags only where nothing in the scene stops the
 * press, so over a screen that receives pointer events, the visitor drags
 * with another button, such as the right one. Over an entry that draws with
 * the DOM, on the overlay, that press drags the view round too, and the
 * entry doesn't receive it.
 *
 * A mouse drag locks the pointer until you let the button go, as games do.
 * Pointer Lock is the browser's way to hide the cursor and report only how
 * far the mouse moves. So you can turn as far as you like, and the turn
 * doesn't stop when the cursor reaches the window's edge. A browser that
 * won't lock the pointer still drags, as far as the cursor can go.
 *
 * With a `mouseCapture`, a click on the scene captures the mouse, and moving
 * it then looks round until Escape, or the page, frees it. Further clicks do
 * nothing, unless the visitor's hand is out (`isHandOut`) or a press uses what
 * they look at (`pressesAhead`). While the mouse is
 * free, a click on something that stops the press, such as a slider, uses
 * that instead of capturing the mouse.
 */
export function LookDragView(bindings: LookDragViewBindings): Container {
    const { scene, width, height, radiansPerPixel, onTurned, onTilted, overlay, canLook, mouseCapture, isHandOut, pressesAhead = false, onHandUsed } = bindings;
    const area = new Rectangle(0, 0, typeof width === 'function' ? width() : width, height);
    const view = new Container({ label: 'look-drag', hitArea: area, children: [scene] });
    // Where the pointer was at the last report, in the view's pixels
    let lastX = 0;
    let lastY = 0;
    // The canvas the pointer is locked to, while a mouse drag has it locked
    let lockedTo: Element | undefined;
    // How many of the view's pixels one pixel of the page is, measured as each drag starts
    let pixelsPerMove = 1;
    // Each lock's first move is skipped, since some browsers report a jump in it
    let isFirstMove = false;
    // Whether the press may still turn out to be a click, and where it was
    let isClick = false;
    let pressX = 0;
    let pressY = 0;
    // With a mouse capture, the canvas that the mouse was pressed on, until the press becomes a drag
    let clickedCanvas: Element | undefined;
    const origin = new Point();
    const step = new Point();

    listenToPointer({
        target: view,
        onPressed: (x, y) => {
            lastX = x;
            lastY = y;
            pressX = x;
            pressY = y;
        },
        onMoved: (x, y) => {
            if (mouseCapture?.isCaptured === true || canLook?.() === false) return;
            if (isClick && Math.hypot(x - pressX, y - pressY) > CLICK_SLOP) {
                // The press has become a drag
                isClick = false;
                if (clickedCanvas !== undefined) lockTo(clickedCanvas);
            }
            // A locked cursor doesn't move, so the mouse's own moves turn the view instead
            if (!isLocked()) {
                onTurned((x - lastX) * findRadiansPerPixel());
                onTilted((lastY - y) * findRadiansPerPixel());
            }
            lastX = x;
            lastY = y;
        },
        onReleased: () => {
            unlock();
            if (!isClick) return;
            isClick = false;
            if (clickedCanvas !== undefined) mouseCapture?.start(clickedCanvas);
        },
        onCancelled: () => {
            unlock();
            isClick = false;
        },
    });
    const mouse = mouseCapture === undefined || overlay === undefined ? undefined : addVisitorMouse(mouseCapture, overlay);
    if (mouse !== undefined || typeof width === 'function') {
        setRefresh(view, () => {
            if (typeof width === 'function') area.width = width();
            // The scene may have moved under the hand. Its event waits until the frame is over
            if (mouse !== undefined) queueMicrotask(mouse.followHand);
        });
    }
    view.on('pointerdown', startClickOrDrag);
    overlay?.addEventListener('pointerdown', onOverlayPressed, { capture: true });
    overlay?.addEventListener('contextmenu', preventContextMenu);
    view.on('destroyed', () => {
        unlock();
        mouseCapture?.stop();
        mouse?.destroy();
        overlay?.removeEventListener('pointerdown', onOverlayPressed, { capture: true });
        overlay?.removeEventListener('contextmenu', preventContextMenu);
    });
    return view;

    /**
     * Locks the pointer to the canvas for a mouse drag. With a mouse capture,
     * the primary button's press waits, since it may be a click.
     */
    function startClickOrDrag(e: FederatedPointerEvent): void {
        clickedCanvas = undefined;
        isClick = e.button === 0 && canLook?.() !== false;
        const canvas = e.nativeEvent.target;
        if (e.pointerType !== 'mouse' || !(canvas instanceof Element) || mouseCapture?.isCaptured === true || canLook?.() === false) return;
        if (mouseCapture !== undefined && e.button === 0) clickedCanvas = canvas;
        else lockTo(canvas);
    }

    /**
     * Starts a drag from a press on the overlay with a mouse button other
     * than the primary, over an entry that draws with the DOM. It's caught on
     * its way down, so the entry doesn't receive it.
     */
    function onOverlayPressed(e: PointerEvent): void {
        if (e.pointerType !== 'mouse' || e.button === 0 || overlay === undefined) return;
        e.preventDefault();
        e.stopPropagation();
        lockTo(overlay);
    }

    function preventContextMenu(e: Event): void {
        e.preventDefault();
    }

    /** Locks the pointer to `element` for a mouse drag, which the mouse's own moves then turn. */
    function lockTo(element: Element): void {
        if (!('requestPointerLock' in element) || lockedTo !== undefined) return;
        measurePixelsPerMove();
        lockedTo = element;
        isFirstMove = true;
        document.addEventListener('pointermove', onLockedMove);
        // Pixi may not see the release of a locked pointer, so the page's own release unlocks it too
        document.addEventListener('pointerup', unlock);
        // In Chrome, the request is a promise, which rejects if the lock fails, as it does just after Esc ends one
        const request: unknown = element.requestPointerLock();
        if (request instanceof Promise) request.then(() => releaseLateLock(element), unlock);
    }

    /** Frees the pointer if the browser locked it to `element` only after the drag had ended. */
    function releaseLateLock(element: Element): void {
        if (lockedTo === element || mouseCapture?.isCaptured === true) return;
        if (document.pointerLockElement === element) document.exitPointerLock();
    }

    function onLockedMove(e: PointerEvent): void {
        if (!isLocked()) return;
        if (isFirstMove) {
            isFirstMove = false;
            return;
        }
        isClick = false;
        turnBy(e.movementX, e.movementY);
    }

    /** Measures how the view is scaled on the canvas. Pixi's pixels are the page's. */
    function measurePixelsPerMove(): void {
        view.toLocal(origin.set(0, 0), undefined, origin);
        view.toLocal(step.set(1, 0), undefined, step);
        pixelsPerMove = step.x - origin.x;
    }

    /** Follows the mouse, and adds the visitor's hand to the view. */
    function addVisitorMouse(capture: MouseCapture, viewOverlay: HTMLElement): VisitorMouse {
        const captured = createVisitorMouse({
            mouseCapture: capture,
            isHandOut: () => isHandOut?.() === true,
            pressesAhead,
            // The overlay covers just the view
            measureView: (place) => {
                const box = viewOverlay.getBoundingClientRect();
                place.left = box.left;
                place.top = box.top;
                place.width = box.width;
                place.height = box.height;
                place.scale = box.height / height;
            },
            onLooked: (x, y) => {
                measurePixelsPerMove();
                turnBy(x, y);
            },
            onHandUsed,
        });
        if (pressesAhead) {
            view.addChild(AimView({
                isShown: () => captured.isAiming,
                x: () => area.width / 2,
                y: () => height / 2,
                isPressed: () => captured.isPressed,
                isOverControl: () => captured.isOverControl,
            }));
        }
        view.addChild(HandView({
            isShown: () => captured.isHandShown,
            handX: () => area.width / 2 + captured.handX,
            handY: () => height / 2 + captured.handY,
            isPressed: () => captured.isPressed,
            isOverControl: () => captured.isOverControl,
        }));
        return captured;
    }

    /** Looks round by a move of the mouse, in the page's pixels. */
    function turnBy(moveX: number, moveY: number): void {
        onTurned(moveX * pixelsPerMove * findRadiansPerPixel());
        onTilted(-moveY * pixelsPerMove * findRadiansPerPixel());
    }

    function findRadiansPerPixel(): number {
        return typeof radiansPerPixel === 'function' ? radiansPerPixel() : radiansPerPixel;
    }

    /** Releases the pointer lock, if a drag took one. */
    function unlock(): void {
        if (lockedTo === undefined) return;
        document.removeEventListener('pointermove', onLockedMove);
        document.removeEventListener('pointerup', unlock);
        if (isLocked()) document.exitPointerLock();
        lockedTo = undefined;
    }

    function isLocked(): boolean {
        return lockedTo !== undefined && document.pointerLockElement === lockedTo;
    }
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** How far a press can move and still be a click, in the view's pixels. */
const CLICK_SLOP = 4;
