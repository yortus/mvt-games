/** @jsxImportSource @mvtjs/html */
import { PerfmonView } from '@mvtjs/html';
import type { MetricKind, PerformanceMetrics } from '@mvtjs/utils';
import { listenToElementPointer } from '../input';
import './perfmon-float.css';

// The meter goes with the panel. A page that loads the panel the first time
// the Perfmon opens loads the meter then too, so its first load includes neither
export { createPerformanceMeter, type PerformanceMeter, type PerformanceMeterOptions } from '@mvtjs/utils';

// ---------------------------------------------------------------------------
// Bindings
// ---------------------------------------------------------------------------

/** What the floating Perfmon shows. */
export interface PerfmonFloatViewBindings {
    /** Whether the Perfmon is open. */
    readonly isOpen: () => boolean;
    /** How fast the page runs, or undefined while there is nothing to show. */
    readonly metrics: () => PerformanceMetrics | undefined;
    /** The metrics that can't be measured as things stand, shown as n/a. */
    readonly unmeasured: () => readonly MetricKind[];
    /**
     * What the explanation says first, about the panel on this page, such as
     * how to move it and how to close it. Read once.
     */
    readonly infoNote: string;
    /**
     * How far down the window the panel can't be dragged above, in CSS
     * pixels, such as the height of a bar across the top of the page. It is
     * read as the panel is dragged, and as the window changes size. Defaults
     * to 0, the window's top.
     */
    readonly minTop?: () => number;
}

// ---------------------------------------------------------------------------
// View
// ---------------------------------------------------------------------------

/**
 * The Perfmon, in a panel with a title bar, floating over the page. It first
 * sits near the window's top right corner, or wherever the page's stylesheet
 * places `.perfmon-float`. The visitor can drag it from anywhere on it but
 * its buttons, with a mouse or a finger, anywhere in the window below
 * `minTop`, and it stays where they leave it, kept in view as the window
 * changes size. The explanation's text is left to scroll, rather than drag.
 * The page opens and closes it, and says how in `infoNote`.
 */
export function PerfmonFloatView(bindings: PerfmonFloatViewBindings): Element {
    // Presentation state: where the visitor has dragged the panel, its left
    // and top in the viewport, in CSS pixels. Undefined until the first drag,
    // while it sits where it first drops
    let x: number | undefined;
    let y = 0;
    let drag: Drag | undefined;
    let root: HTMLElement | undefined;
    let drawnX: number | undefined;
    let drawnY = 0;
    let isDragDrawn = false;
    let stopDragging: (() => void) | undefined;
    window.addEventListener('resize', keepInView);

    const panel = PerfmonView({ metrics: bindings.metrics, unmeasured: bindings.unmeasured, title: 'Performance', infoNote: bindings.infoNote });

    return (
        <div
            class="perfmon-float"
            visible={bindings.isOpen}
            ref={listenToDrags}
            onRefresh={refresh}
            onDestroyed={() => {
                window.removeEventListener('resize', keepInView);
                stopDragging?.();
            }}
        >
            {panel}
        </div>
    );

    /** Writes where the panel was dragged to, once it has been, and whether it is being dragged now. */
    function refresh(e: HTMLElement): void {
        const isDragging = drag !== undefined;
        if (isDragging !== isDragDrawn) {
            isDragDrawn = isDragging;
            e.classList.toggle('is-dragging', isDragging);
        }
        if (x === undefined || (x === drawnX && y === drawnY)) return;
        if (drawnX === undefined) e.classList.add('is-moved');
        drawnX = x;
        drawnY = y;
        e.style.left = `${x}px`;
        e.style.top = `${y}px`;
    }

    /**
     * Follows one pointer at a time over the panel. A drag ends however the
     * pointer lets go, even where its pointerup never arrives.
     */
    function listenToDrags(e: HTMLElement): void {
        root = e;
        stopDragging = listenToElementPointer({
            element: e,
            isPressFollowed: isOnDragArea,
            onPressed: (pointerX, pointerY) => {
                const { left, top } = placeOf(e);
                drag = { startX: pointerX, startY: pointerY, fromX: left, fromY: top };
            },
            onMoved: (pointerX, pointerY) => {
                if (drag === undefined) return;
                x = drag.fromX + pointerX - drag.startX;
                y = drag.fromY + pointerY - drag.startY;
                keepInView();
            },
            onReleased: () => {
                drag = undefined;
            },
        });
    }

    /**
     * Moves the panel, once dragged, back inside the window wherever it would
     * stand out of it. Its box is measured where it shows now, then moved to
     * `x` and `y`. A panel that the page has turned, with a CSS transform,
     * has a box of another shape from its left and top, which this measures too.
     */
    function keepInView(): void {
        if (root === undefined || x === undefined || !bindings.isOpen()) return;
        const box = root.getBoundingClientRect();
        const shown = placeOf(root);
        const dx = x - shown.left;
        const dy = y - shown.top;
        const page = document.documentElement;
        x += shiftInto(box.left + dx, box.right + dx, 0, page.clientWidth);
        y += shiftInto(box.top + dy, box.bottom + dy, bindings.minTop?.() ?? 0, page.clientHeight);
    }
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** A drag in progress: where it was pressed, and where the panel was then. */
interface Drag {
    readonly startX: number;
    readonly startY: number;
    readonly fromX: number;
    readonly fromY: number;
}

/** Whether a press lands where it drags the panel. That is anywhere but a button, or the explanation's text, which scrolls. */
function isOnDragArea(e: PointerEvent): boolean {
    if (!(e.target instanceof Element)) return false;
    return e.target.closest('button') === null && e.target.closest('.mvt-perfmon-info-body') === null;
}

/**
 * How far to move a span from `start` to `end` to bring it inside `min` to
 * `max`. A span longer than that keeps its start inside.
 */
function shiftInto(start: number, end: number, min: number, max: number): number {
    if (end > max) return Math.max(max - end, min - start);
    return start < min ? min - start : 0;
}

/** Where the panel is placed: its left and top, as the stylesheet or a drag put them. */
function placeOf(e: HTMLElement): { readonly left: number; readonly top: number } {
    const style = getComputedStyle(e);
    return { left: parseFloat(style.left), top: parseFloat(style.top) };
}
