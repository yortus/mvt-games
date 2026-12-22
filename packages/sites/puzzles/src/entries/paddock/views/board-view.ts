import { Container, type FederatedPointerEvent, type FederatedWheelEvent, Graphics, Point, Rectangle, Text } from 'pixi.js';
import { setRefresh, setUpdate } from '@mvtjs/pixi';
import type { GridGesturesViewModel } from '@mvtjs/game-kit/input';
import { watch } from '@mvtjs/utils';
import { CLASH_COLOR, DIM_TEXT_COLOR, FONT_FAMILY, INK_COLOR } from '../../../shared';
import { type ClueState, FENCE, type PaddockPuzzle, type SideMark } from '../models';
import { createBoardGesturesViewModel } from './board-gestures-view-model';
import { createWheelViewModel } from './wheel-view-model';
import {
    CROSS_COLOR, DRAWN_SQUARE_SIZE, FENCE_COLOR, FENCE_EDGE_COLOR, FINISHED_FENCE_COLOR, GRASS_COLOR, GRASS_EDGE_COLOR, GUIDE_COLOR, PASTURE_COLOR,
    POST_COLOR,
} from './view-constants';

// ---------------------------------------------------------------------------
// Bindings
// ---------------------------------------------------------------------------

/** Where the paddock is seen from, which the board reads every refresh. A `CameraViewModel` is one. */
export interface BoardCamera {
    /** How big a square is shown, in pixels. */
    readonly zoom: number;
    /** The point on the paddock at the window's middle, in squares. */
    readonly centreX: number;
    readonly centreY: number;
}

/** A paddock being fenced, or shown fenced. */
export interface BoardViewBindings {
    /** The paddock. The board is built afresh for each new one. */
    puzzle: () => PaddockPuzzle;
    /** The window the paddock is seen through, from the board's origin, read once. */
    width: number;
    height: number;
    /** Where the paddock is seen from, read once and followed every refresh. */
    camera: BoardCamera;
    markAt: (side: number) => SideMark;
    /** Whether `post`'s sides break a rule, which rings it in red. */
    isClashAt: (post: number) => boolean;
    /** Whether `side` is fenced as part of a loop closed too soon, which shows it in red. */
    isWrongLoopAt: (side: number) => boolean;
    /** How `cell`'s clue stands. A met clue fades, and a broken one shows in red. */
    clueStateAt: (cell: number) => ClueState;
    /** Whether the paddock is fenced. As it is, the crosses go, the fence is painted, and the pasture greens. */
    isSolved: () => boolean;
    /** A count that rises with every change to the marks, so the board is redrawn only as they change. */
    changes: () => number;
    /** A count that rises as each puzzle opens, so a fresh copy of the same paddock, started again, is redrawn too. */
    puzzlesOpened: () => number;
    /** The player dragged along `side`, from post to post. Without this binding, the board ignores the pointer. */
    onDraggedAlong?: (side: number) => void;
    /** The player let go, after dragging along a side or more. */
    onDragFinished?: () => void;
    /** The player tapped `side`, or clicked it. */
    onSideTapped?: (side: number) => void;
    /**
     * The player moved the paddock by (`deltaX`, `deltaY`) pixels. A finger
     * or the mouse dragged from the middle of a square, two fingers dragged,
     * on a screen or a touchpad, or the mouse dragged with its right or
     * middle button.
     */
    onPanned?: (deltaX: number, deltaY: number) => void;
    /**
     * The player zoomed by `factor` about (`x`, `y`) in the window. Two
     * fingers pinched, on a screen or a touchpad, or the mouse's wheel
     * turned. Above 1 is closer in.
     */
    onZoomed?: (factor: number, x: number, y: number) => void;
}

// ---------------------------------------------------------------------------
// View
// ---------------------------------------------------------------------------

/**
 * The paddock and its clues, seen through a window, as a patch of dry grass
 * with a post at every corner of every square. The fence you build is
 * weathered timber, and the sides you cross out show a small cross. A post
 * whose sides break a rule is ringed in red, and a loop closed too soon is
 * red. When the fence is right, the crosses go, the fence is painted white,
 * and the pasture inside it greens, in a sweep from the top left.
 *
 * The whole paddock is drawn once at a fixed size, a square to
 * `DRAWN_SQUARE_SIZE` pixels, and scaled and moved to the camera, so
 * zooming and moving about redraws nothing. The marks are drawn again only
 * as they change, and the pasture only as it spreads.
 *
 * One finger, or the mouse's left button, taps sides and drags along them
 * from a post. The gestures view model decides which sides, and whoever the
 * board reports to decides what that does to them. A drag from the middle of
 * a square moves the paddock instead. Two fingers move and zoom it, on a
 * screen or a touchpad, and a second finger that lands during a drag ends
 * the drag where it is. The mouse's wheel zooms. A touchpad's scroll and
 * pinch reach the page as the wheel too, and the wheel view model tells
 * them apart.
 */
export function BoardView(bindings: BoardViewBindings): Container {
    const { width, height, camera } = bindings;
    const view = new Container();
    view.label = 'board';
    const isInteractive = bindings.onDraggedAlong !== undefined;
    const watcher = watch({ changes: bindings.changes, isSolved: bindings.isSolved, opened: bindings.puzzlesOpened });
    const windowMask = new Graphics().rect(0, 0, width, height).fill(0xffffff);
    const content = new Container();
    view.addChild(content, windowMask);
    view.mask = windowMask;

    // The paddock shown, and what was built for it
    let puzzle: PaddockPuzzle | undefined;
    let pasture = new Graphics();
    let marks = new Graphics();
    let alerts = new Graphics();
    let clueTexts: Text[] = [];
    let clueCells: number[] = [];
    let gestures: GridGesturesViewModel | undefined;
    // The squares inside the fence, in the order the pasture greens, and how many it has reached
    let pastureCells: Int32Array = new Int32Array(0);
    let greenCount = 0;
    // The pasture's time since the paddock was fenced, and whether the paddock shown is fenced
    let greeningMs = 0;
    let isShowingSolved = false;
    build(bindings.puzzle());

    if (isInteractive) listenToPointers();
    setUpdate(view, update);
    setRefresh(view, refresh);
    return view;

    function update(deltaMs: number): void {
        // The pasture greens from the moment the paddock is fenced
        const isSolved = bindings.isSolved();
        if (isSolved !== isShowingSolved) {
            isShowingSolved = isSolved;
            greeningMs = 0;
        }
        if (isShowingSolved) greeningMs += deltaMs;
    }

    function refresh(): void {
        const next = bindings.puzzle();
        if (next !== puzzle) build(next);
        const w = watcher.poll();
        if (w.changes.changed || w.isSolved.changed || w.opened.changed) drawMarks();
        drawPasture();
        const scale = camera.zoom / DRAWN_SQUARE_SIZE;
        content.scale.set(scale);
        content.position.set(width / 2 - camera.centreX * camera.zoom, height / 2 - camera.centreY * camera.zoom);
    }

    /** Builds the board for `next`: its unchanging layers, and its clues. */
    function build(next: PaddockPuzzle): void {
        puzzle = next;
        const { grid, clues } = next;
        const { rows, cols, cellCount, postCount } = grid;
        const size = DRAWN_SQUARE_SIZE;
        pastureCells = listPastureCells(next);

        for (const child of content.removeChildren()) child.destroy({ children: true });
        const pad = size * GRASS_PAD_SHARE;
        const ground = new Graphics()
            .roundRect(-pad, -pad, cols * size + pad * 2, rows * size + pad * 2, pad * 0.6)
            .fill(GRASS_COLOR)
            .stroke({ color: GRASS_EDGE_COLOR, width: size * EDGE_SHARE });
        // Faint guides along every line, so a big paddock's rows and columns are easy to follow
        for (let col = 0; col <= cols; col++) ground.moveTo(col * size, 0).lineTo(col * size, rows * size);
        for (let row = 0; row <= rows; row++) ground.moveTo(0, row * size).lineTo(cols * size, row * size);
        ground.stroke({ color: GUIDE_COLOR, width: size * GUIDE_SHARE });
        pasture = new Graphics();
        marks = new Graphics();
        const posts = new Graphics();
        const post = size * POST_SHARE;
        for (let i = 0; i < postCount; i++) {
            posts.rect((i % (cols + 1)) * size - post / 2, Math.floor(i / (cols + 1)) * size - post / 2, post, post);
        }
        posts.fill(POST_COLOR);
        alerts = new Graphics();
        content.addChild(ground, pasture, marks, posts, alerts);

        clueTexts = [];
        clueCells = [];
        const style = { fontFamily: FONT_FAMILY, fontSize: size * CLUE_SHARE, fontWeight: '600', fill: 0xffffff } as const;
        for (let cell = 0; cell < cellCount; cell++) {
            if (clues[cell] < 0) continue;
            const text = new Text({ text: CLUE_TEXTS[clues[cell]], style });
            text.anchor.set(0.5);
            text.position.set(((cell % cols) + 0.5) * size, (Math.floor(cell / cols) + 0.5) * size);
            content.addChild(text);
            clueTexts.push(text);
            clueCells.push(cell);
        }

        if (isInteractive) {
            view.hitArea = new Rectangle(0, 0, width, height);
            view.cursor = 'crosshair';
            gestures = createBoardGesturesViewModel({
                grid,
                onDraggedAlong: (side) => bindings.onDraggedAlong?.(side),
                onDragFinished: () => bindings.onDragFinished?.(),
                onSideTapped: (side) => bindings.onSideTapped?.(side),
            });
        }
        // A paddock fenced already shows fenced at once, with the pasture all green
        isShowingSolved = bindings.isSolved();
        greeningMs = isShowingSolved ? GREENING_MS : 0;
        greenCount = 0;
        drawMarks();
        drawPasture();
    }

    /** Draws the crosses, the fence and the posts that break a rule as they stand, and tints the clues by how they stand. */
    function drawMarks(): void {
        const { grid } = puzzle!;
        const { sideCount, postCount, cols, sidePostA, sidePostB } = grid;
        const size = DRAWN_SQUARE_SIZE;
        const isSolved = bindings.isSolved();

        marks.clear();
        // Crosses, at the middle of each side crossed out, until the paddock is fenced
        if (!isSolved) {
            const arm = size * CROSS_SHARE;
            let hasCrosses = false;
            for (let side = 0; side < sideCount; side++) {
                if (bindings.markAt(side) !== 'cross') continue;
                const x = ((toPostX(sidePostA[side], cols) + toPostX(sidePostB[side], cols)) / 2) * size;
                const y = ((toPostY(sidePostA[side], cols) + toPostY(sidePostB[side], cols)) / 2) * size;
                marks.moveTo(x - arm, y - arm).lineTo(x + arm, y + arm).moveTo(x - arm, y + arm).lineTo(x + arm, y - arm);
                hasCrosses = true;
            }
            if (hasCrosses) marks.stroke({ color: CROSS_COLOR, width: size * CROSS_LINE_SHARE, cap: 'round' });
        }

        // The fence is traced twice, once for its dark edge and once for the timber on top, since a stroke uses up its path.
        // A loop closed too soon is traced apart, in red
        const fenceWidth = size * FENCE_SHARE;
        for (let pass = 0; pass < 2; pass++) {
            const isWrong = pass === 1;
            if (!traceFence(isWrong)) continue;
            marks.stroke({ color: FENCE_EDGE_COLOR, width: fenceWidth, cap: 'round', join: 'round' });
            traceFence(isWrong);
            const color = isWrong ? CLASH_COLOR : isSolved ? FINISHED_FENCE_COLOR : FENCE_COLOR;
            marks.stroke({ color, width: fenceWidth * FENCE_CORE_SHARE, cap: 'round', join: 'round' });
        }

        // A post that breaks a rule is ringed in red
        alerts.clear();
        let hasClashes = false;
        for (let post = 0; post < postCount; post++) {
            if (!bindings.isClashAt(post)) continue;
            alerts.circle(toPostX(post, cols) * size, toPostY(post, cols) * size, size * CLASH_RING_SHARE);
            hasClashes = true;
        }
        if (hasClashes) alerts.stroke({ color: CLASH_COLOR, width: size * CLASH_LINE_SHARE });

        for (let i = 0; i < clueTexts.length; i++) {
            const state = isSolved ? 'open' : bindings.clueStateAt(clueCells[i]);
            clueTexts[i].tint = state === 'broken' ? CLASH_COLOR : state === 'met' ? DIM_TEXT_COLOR : INK_COLOR;
            clueTexts[i].alpha = state === 'met' ? MET_CLUE_ALPHA : 1;
        }
    }

    /** Traces the fence marked, on `marks`: the sides of loops closed too soon, or the rest. Returns whether there were any. */
    function traceFence(isWrong: boolean): boolean {
        const { sideCount, cols, sidePostA, sidePostB } = puzzle!.grid;
        const size = DRAWN_SQUARE_SIZE;
        let hasFence = false;
        for (let side = 0; side < sideCount; side++) {
            if (bindings.markAt(side) !== 'fence' || bindings.isWrongLoopAt(side) !== isWrong) continue;
            const a = sidePostA[side];
            const b = sidePostB[side];
            marks.moveTo(toPostX(a, cols) * size, toPostY(a, cols) * size).lineTo(toPostX(b, cols) * size, toPostY(b, cols) * size);
            hasFence = true;
        }
        return hasFence;
    }

    /** Greens the squares inside the fence, in order, as far as the pasture has spread since the paddock was fenced. */
    function drawPasture(): void {
        const { cols } = puzzle!.grid;
        const size = DRAWN_SQUARE_SIZE;
        const reached = isShowingSolved ? Math.min(pastureCells.length, Math.ceil((greeningMs / GREENING_MS) * pastureCells.length)) : 0;
        if (reached < greenCount) {
            pasture.clear();
            greenCount = 0;
        }
        // Each square the pasture reaches is added to what is drawn already
        if (reached === greenCount) return;
        for (; greenCount < reached; greenCount++) {
            const cell = pastureCells[greenCount];
            pasture.rect((cell % cols) * size, Math.floor(cell / cols) * size, size, size);
        }
        pasture.fill(PASTURE_COLOR);
    }

    /**
     * Follows the pointers over the window. What a press does is set as it
     * lands, and kept until every pointer is up:
     *
     * - **Gestures**: the first finger, or the mouse's left button, near a
     *   post, taps and drags through the gestures.
     * - **Tap or pan**: the first finger, or the mouse's left button, near
     *   the middle of a square. It taps the side nearest it, unless it moves
     *   a few pixels first. Then it moves the paddock instead.
     * - **Pan**: the mouse's right or middle button moves the paddock.
     * - **Pinch**: a second finger ends the first's gesture where it is. The
     *   two then move the paddock, by how far their middle moves, and zoom
     *   it, by how far apart they move.
     *
     * The wheel zooms about the pointer, or moves the paddock, as the wheel
     * view model says.
     */
    function listenToPointers(): void {
        view.eventMode = 'static';
        // Where each pointer held down was last, in the window's pixels
        const held = new Map<number, Point>();
        const point = new Point();
        const wheel = createWheelViewModel();
        let press: PressKind = 'none';
        let slop = 0;
        let gestureId: number | undefined;
        // Where a press that may yet be a click landed
        let pressX = 0;
        let pressY = 0;
        let lastMiddleX = 0;
        let lastMiddleY = 0;
        let lastSpread = 0;
        // Set by a right button press on the board, so the menu that the browser opens for it is stopped
        let isStoppingMenu = false;

        view.on('pointerdown', (e: FederatedPointerEvent) => {
            const { x, y } = e.getLocalPosition(view, point);
            const isMouse = e.pointerType === 'mouse';
            if (isMouse && held.size > 0) return;
            if (!isMouse && held.size >= 2) return;
            held.set(e.pointerId, new Point(x, y));
            if (isMouse && e.button !== 0) {
                press = 'pan';
                isStoppingMenu = e.button === 2;
                return;
            }
            if (held.size === 2) {
                // A second finger: the first's gesture ends where it is, and the two move and zoom from here
                gestureId = undefined;
                gestures?.cancel();
                press = 'pinch';
                measurePinch();
                return;
            }
            gestureId = e.pointerId;
            gestures?.press(toPaddockX(x), toPaddockY(y));
            press = gestures?.lattice === 'cells' ? 'tap-or-pan' : 'gestures';
            slop = isMouse ? CLICK_SLOP : TAP_SLOP;
            pressX = x;
            pressY = y;
        });
        view.on('globalpointermove', (e: FederatedPointerEvent) => {
            const last = held.get(e.pointerId);
            if (last === undefined) return;
            const { x, y } = e.getLocalPosition(view, point);
            const deltaX = x - last.x;
            const deltaY = y - last.y;
            last.set(x, y);
            if (press === 'tap-or-pan' && Math.hypot(x - pressX, y - pressY) > slop) {
                // Moved too far for a tap, so the press moves the paddock from where it landed
                gestures?.cancel();
                press = 'pan';
                bindings.onPanned?.(x - pressX, y - pressY);
            }
            else if (press === 'pan') bindings.onPanned?.(deltaX, deltaY);
            else if (press === 'gestures' && e.pointerId === gestureId) gestures?.move(toPaddockX(x), toPaddockY(y));
            else if (press === 'pinch' && held.size === 2) {
                const middleX = lastMiddleX;
                const middleY = lastMiddleY;
                const spread = lastSpread;
                measurePinch();
                bindings.onPanned?.(lastMiddleX - middleX, lastMiddleY - middleY);
                if (spread > 0 && lastSpread > 0) bindings.onZoomed?.(lastSpread / spread, lastMiddleX, lastMiddleY);
            }
        });
        view.on('pointerup', release);
        view.on('pointerupoutside', release);
        view.on('wheel', (e: FederatedWheelEvent) => {
            const { x, y } = e.getLocalPosition(view, point);
            // The older measure is on the browser's own event, in Chrome, Safari and Firefox
            const native = e.nativeEvent as WheelEvent & { readonly wheelDeltaY?: number };
            const action = wheel.readTurn({
                deltaX: e.deltaX,
                deltaY: e.deltaY,
                deltaMode: e.deltaMode,
                isZoomKeyHeld: e.ctrlKey || e.metaKey,
                wheelDeltaY: native.wheelDeltaY,
                timeMs: native.timeStamp,
            });
            if (action.kind === 'zoom') bindings.onZoomed?.(action.factor, x, y);
            else bindings.onPanned?.(action.deltaX, action.deltaY);
        });

        if (typeof window === 'undefined') return;
        const onCancel = (e: PointerEvent): void => {
            if (held.has(e.pointerId)) releaseAll();
        };
        const onMenu = (e: MouseEvent): void => {
            if (!isStoppingMenu) return;
            isStoppingMenu = false;
            e.preventDefault();
        };
        // Captured, so an element that stops the cancel on its way up can't hide it
        window.addEventListener('pointercancel', onCancel, true);
        window.addEventListener('blur', releaseAll);
        window.addEventListener('contextmenu', onMenu, true);
        view.once('destroyed', () => {
            window.removeEventListener('pointercancel', onCancel, true);
            window.removeEventListener('blur', releaseAll);
            window.removeEventListener('contextmenu', onMenu, true);
        });

        function release(e: FederatedPointerEvent): void {
            if (!held.delete(e.pointerId)) return;
            if (e.pointerId === gestureId) {
                gestureId = undefined;
                // A press near a square's middle that didn't move is a click, which the gestures report as a tap
                if (press === 'gestures' || press === 'tap-or-pan') gestures?.release();
            }
            // A finger left behind after a pinch does nothing until every finger is up
            lastSpread = 0;
            if (held.size === 0) press = 'none';
        }

        function releaseAll(): void {
            if (held.size === 0) return;
            held.clear();
            if (gestureId !== undefined) gestures?.cancel();
            gestureId = undefined;
            press = 'none';
            lastSpread = 0;
        }

        /** Measures where the middle of the two fingers is, and how far apart they are. */
        function measurePinch(): void {
            let first: Point | undefined;
            for (const p of held.values()) {
                if (first === undefined) {
                    first = p;
                    continue;
                }
                lastMiddleX = (first.x + p.x) / 2;
                lastMiddleY = (first.y + p.y) / 2;
                lastSpread = Math.hypot(p.x - first.x, p.y - first.y);
            }
        }
    }

    /** Where a point in the window is on the paddock, in squares, across and down from its top left post. */
    function toPaddockX(x: number): number {
        return camera.centreX + (x - width / 2) / camera.zoom;
    }

    function toPaddockY(y: number): number {
        return camera.centreY + (y - height / 2) / camera.zoom;
    }
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** The grass round the posts, a post's size, a fence's width, an arm of a cross and its line, and the lines of the guides and the grass's edge, each as a share of a square. */
const GRASS_PAD_SHARE = 0.3;
const POST_SHARE = 0.13;
const FENCE_SHARE = 0.15;
const CROSS_SHARE = 0.07;
const CROSS_LINE_SHARE = 0.035;
const GUIDE_SHARE = 0.02;
const EDGE_SHARE = 0.03;
/** How much of the fence's width is its timber, inside its darker edge. */
const FENCE_CORE_SHARE = 0.55;
/** The ring round a post that breaks a rule, and its line, as a share of a square. */
const CLASH_RING_SHARE = 0.17;
const CLASH_LINE_SHARE = 0.05;
/** The clues' size, as a share of a square, and how faint a clue met is. */
const CLUE_SHARE = 0.55;
const MET_CLUE_ALPHA = 0.4;
/** Each clue's text, made once. */
const CLUE_TEXTS: readonly string[] = ['0', '1', '2', '3'];
/** How long the pasture takes to green, in ms, whatever the paddock's size. */
const GREENING_MS = 1400;

/** What a press on the board does, which is set as it lands. See `listenToPointers`. */
type PressKind = 'none' | 'gestures' | 'tap-or-pan' | 'pan' | 'pinch';

/** How far a press near a square's middle may move and still be a tap, in pixels: a click with a mouse, and a tap with a finger, which wobbles more. */
const CLICK_SLOP = 5;
const TAP_SLOP = 10;

function toPostX(post: number, cols: number): number {
    return post % (cols + 1);
}

function toPostY(post: number, cols: number): number {
    return Math.floor(post / (cols + 1));
}

/**
 * The squares inside the solution's fence, in the order the pasture greens
 * them: by how far they are from the top left, along the diagonals. A square
 * is inside if the fence crosses the column above it an odd number of times.
 */
function listPastureCells(puzzle: PaddockPuzzle): Int32Array {
    const { grid, solution } = puzzle;
    const { rows, cols } = grid;
    const inside: number[] = [];
    for (let diagonal = 0; diagonal < rows + cols - 1; diagonal++) {
        for (let row = Math.max(0, diagonal - cols + 1); row <= Math.min(rows - 1, diagonal); row++) {
            const col = diagonal - row;
            let crossings = 0;
            for (let r = 0; r <= row; r++) if (solution[r * cols + col] === FENCE) crossings++;
            if (crossings % 2 === 1) inside.push(row * cols + col);
        }
    }
    return Int32Array.from(inside);
}
