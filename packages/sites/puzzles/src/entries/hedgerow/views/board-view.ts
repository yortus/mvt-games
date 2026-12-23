import { Container, type FederatedPointerEvent, type FederatedWheelEvent, Graphics, Point, Rectangle, Text } from 'pixi.js';
import { setRefresh, setUpdate } from '@mvtjs/pixi';
import type { GridGesturesViewModel } from '@mvtjs/game-kit/input';
import { watch } from '@mvtjs/utils';
import { CLASH_COLOR, FONT_FAMILY } from '../../../shared';
import { type ClueState, HEDGE, type HedgerowPuzzle, type SideMark } from '../models';
import { createBoardGesturesViewModel } from './board-gestures-view-model';
import { createWheelViewModel } from './wheel-view-model';
import {
    BLOSSOM_COLOR, CLUE_COLOR, CROSS_COLOR, DAISY_COLOR, DAISY_HEART_COLOR, DRAWN_SQUARE_SIZE, FLOWER_COLORS, FLOWER_HEART_COLOR, GRASS_COLOR,
    GRASS_EDGE_COLOR, GUIDE_COLOR, HEDGE_COLOR, HEDGE_EDGE_COLOR, INSIDE_COLOR, MEADOW_COLOR, MET_CLUE_COLOR, POST_COLOR, ROSE_COLOR,
} from './view-constants';

// ---------------------------------------------------------------------------
// Bindings
// ---------------------------------------------------------------------------

/** Where the field is seen from, which the board reads every refresh. A `CameraViewModel` is one. */
export interface BoardCamera {
    /** How big a square is shown, in pixels. */
    readonly zoom: number;
    /** The point on the field at the window's middle, in squares. */
    readonly centreX: number;
    readonly centreY: number;
}

/** A field being hedged, or shown hedged. */
export interface BoardViewBindings {
    /** The field. The board is built afresh for each new one. */
    puzzle: () => HedgerowPuzzle;
    /** The window the field is seen through, from the board's origin, read once. */
    width: number;
    height: number;
    /** Where the field is seen from, read once and followed every refresh. */
    camera: BoardCamera;
    markAt: (side: number) => SideMark;
    /** Whether `post`'s sides break a rule, which rings it in red. */
    isClashAt: (post: number) => boolean;
    /** Whether `side` is hedged as part of a loop closed too soon, which shows it in red. */
    isWrongLoopAt: (side: number) => boolean;
    /** How `cell`'s clue stands. A met clue fades, and a broken one shows in red. */
    clueStateAt: (cell: number) => ClueState;
    /** Whether the marks show `cell` is inside the field, which shades it a little darker. */
    isInsideAt: (cell: number) => boolean;
    /** Whether the field is hedged. As it is, the crosses go, the hedge blossoms, and the field inside it turns lush green and flowers. */
    isSolved: () => boolean;
    /** A count that rises with every change to the marks, so the board is redrawn only as they change. */
    changes: () => number;
    /** A count that rises as each puzzle opens, so a fresh copy of the same field, started again, is redrawn too. */
    puzzlesOpened: () => number;
    /** The player dragged along `side`, from post to post. Without this binding, the board ignores the pointer. */
    onDraggedAlong?: (side: number) => void;
    /** The player let go, after dragging along a side or more. */
    onDragFinished?: () => void;
    /** The player tapped `side`, or clicked it. */
    onSideTapped?: (side: number) => void;
    /**
     * The player moved the field by (`deltaX`, `deltaY`) pixels. A finger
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
 * The field and its clues, seen through a window, as a meadow in early
 * summer: soft sage grass with a few daisies in it, and a post at every
 * corner of every square. The colours are soft and calm, so the eye rests
 * while the mind works. The hedge you plant is leafy green, and the sides
 * you cross out show a faint cross. The squares your marks show are inside
 * the field are a little darker. A post whose sides break a rule is ringed
 * in red, and a loop closed too soon is red. When the hedge is right, the
 * crosses go, the hedge comes into blossom, and the field inside it turns a
 * lush green in a sweep from the top left, with flowers of every colour
 * popping up as it goes.
 *
 * The whole field is drawn once at a fixed size, a square to
 * `DRAWN_SQUARE_SIZE` pixels, and scaled and moved to the camera, so
 * zooming and moving about redraws nothing. The marks are drawn again only
 * as they change, the green only as it spreads, and the flowers only while
 * they grow.
 *
 * One finger, or the mouse's left button, taps sides and drags along them
 * from a post. The gestures view model decides which sides, and whoever the
 * board reports to decides what that does to them. A drag from the middle of
 * a square moves the field instead. Two fingers move and zoom it, on a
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

    // The field shown, and what was built for it
    let puzzle: HedgerowPuzzle | undefined;
    let shade = new Graphics();
    let meadow = new Graphics();
    let flowers = new Graphics();
    let marks = new Graphics();
    let alerts = new Graphics();
    let clueTexts: Text[] = [];
    let clueCells: number[] = [];
    let gestures: GridGesturesViewModel | undefined;
    // The squares inside the hedge, in the order the green reaches them, how many it has reached, and the flowers
    // in them, a few to a square, in the same order
    let meadowCells: Int32Array = new Int32Array(0);
    let greenCount = 0;
    let flowerPoints: Float32Array = new Float32Array(0);
    let flowerColors: Uint8Array = new Uint8Array(0);
    // The time since the field was hedged, whether the field shown is hedged, and whether its flowers are drawn full grown
    let bloomingMs = 0;
    let isShowingSolved = false;
    let isInFullBloom = false;
    let hasFlowers = false;
    build(bindings.puzzle());

    if (isInteractive) listenToPointers();
    setUpdate(view, update);
    setRefresh(view, refresh);
    return view;

    function update(deltaMs: number): void {
        // The field turns green and flowers from the moment it is hedged
        const isSolved = bindings.isSolved();
        if (isSolved !== isShowingSolved) {
            isShowingSolved = isSolved;
            bloomingMs = 0;
            isInFullBloom = false;
        }
        if (isShowingSolved) bloomingMs += deltaMs;
    }

    function refresh(): void {
        const next = bindings.puzzle();
        if (next !== puzzle) build(next);
        const w = watcher.poll();
        if (w.changes.changed || w.isSolved.changed || w.opened.changed) drawMarks();
        drawMeadow();
        drawFlowers();
        const scale = camera.zoom / DRAWN_SQUARE_SIZE;
        content.scale.set(scale);
        content.position.set(width / 2 - camera.centreX * camera.zoom, height / 2 - camera.centreY * camera.zoom);
    }

    /** Builds the board for `next`: its unchanging layers, and its clues. */
    function build(next: HedgerowPuzzle): void {
        puzzle = next;
        const { grid, clues } = next;
        const { rows, cols, cellCount, postCount } = grid;
        const size = DRAWN_SQUARE_SIZE;
        meadowCells = listFieldCells(next);
        placeFlowers(cols);

        for (const child of content.removeChildren()) child.destroy({ children: true });
        const pad = size * GRASS_PAD_SHARE;
        const ground = new Graphics()
            .roundRect(-pad, -pad, cols * size + pad * 2, rows * size + pad * 2, pad * 0.6)
            .fill(GRASS_COLOR)
            .stroke({ color: GRASS_EDGE_COLOR, width: size * EDGE_SHARE });
        // The shading and the green go under the guides and daisies, which show through
        shade = new Graphics();
        meadow = new Graphics();
        // Faint guides along every line, so a big field's rows and columns are easy to follow
        const details = new Graphics();
        for (let col = 0; col <= cols; col++) details.moveTo(col * size, 0).lineTo(col * size, rows * size);
        for (let row = 0; row <= rows; row++) details.moveTo(0, row * size).lineTo(cols * size, row * size);
        details.stroke({ color: GUIDE_COLOR, width: size * GUIDE_SHARE });
        scatterDaisies(details, rows, cols);
        flowers = new Graphics();
        marks = new Graphics();
        const posts = new Graphics();
        for (let i = 0; i < postCount; i++) posts.circle((i % (cols + 1)) * size, Math.floor(i / (cols + 1)) * size, size * POST_SHARE);
        posts.fill(POST_COLOR);
        alerts = new Graphics();
        content.addChild(ground, shade, meadow, details, flowers, marks, posts, alerts);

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
        // A field hedged already shows hedged at once, all green and in full flower
        isShowingSolved = bindings.isSolved();
        bloomingMs = isShowingSolved ? BLOOMING_MS + GROWING_MS : 0;
        isInFullBloom = false;
        greenCount = 0;
        drawMarks();
        drawMeadow();
        drawFlowers();
    }

    /** Draws the crosses, the hedge and the posts that break a rule as they stand, and tints the clues by how they stand. */
    function drawMarks(): void {
        const { grid } = puzzle!;
        const { sideCount, postCount, cols, sidePostA, sidePostB } = grid;
        const size = DRAWN_SQUARE_SIZE;
        const isSolved = bindings.isSolved();

        // The squares the marks show are inside the field, a little darker
        shade.clear();
        let hasInside = false;
        for (let cell = 0; cell < grid.cellCount; cell++) {
            if (!bindings.isInsideAt(cell)) continue;
            shade.rect((cell % cols) * size, Math.floor(cell / cols) * size, size, size);
            hasInside = true;
        }
        if (hasInside) shade.fill(INSIDE_COLOR);

        marks.clear();
        // Crosses, at the middle of each side crossed out, until the field is hedged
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

        // The hedge is traced twice, once for its dark edge and once for the timber on top, since a stroke uses up its path.
        // A loop closed too soon is traced apart, in red
        const hedgeWidth = size * HEDGE_SHARE;
        for (let pass = 0; pass < 2; pass++) {
            const isWrong = pass === 1;
            if (!traceHedge(isWrong)) continue;
            marks.stroke({ color: HEDGE_EDGE_COLOR, width: hedgeWidth, cap: 'round', join: 'round' });
            traceHedge(isWrong);
            marks.stroke({ color: isWrong ? CLASH_COLOR : HEDGE_COLOR, width: hedgeWidth * HEDGE_CORE_SHARE, cap: 'round', join: 'round' });
        }

        // A post that breaks a rule is ringed in red. A hedge finished is in blossom
        alerts.clear();
        if (isSolved) drawBlossom();
        let hasClashes = false;
        for (let post = 0; post < postCount; post++) {
            if (!bindings.isClashAt(post)) continue;
            alerts.circle(toPostX(post, cols) * size, toPostY(post, cols) * size, size * CLASH_RING_SHARE);
            hasClashes = true;
        }
        if (hasClashes) alerts.stroke({ color: CLASH_COLOR, width: size * CLASH_LINE_SHARE });

        for (let i = 0; i < clueTexts.length; i++) {
            const state = isSolved ? 'open' : bindings.clueStateAt(clueCells[i]);
            clueTexts[i].tint = state === 'broken' ? CLASH_COLOR : state === 'met' ? MET_CLUE_COLOR : CLUE_COLOR;
        }
    }

    /**
     * Puts blossom along the hedge marked, on `alerts`: a flower at the middle
     * of each side, mostly white hawthorn, with a wild rose every few sides.
     */
    function drawBlossom(): void {
        const { sideCount, cols, sidePostA, sidePostB } = puzzle!.grid;
        const size = DRAWN_SQUARE_SIZE;
        for (let pass = 0; pass < 2; pass++) {
            const isRose = pass === 1;
            let hasFlowers = false;
            for (let side = 0; side < sideCount; side++) {
                if (bindings.markAt(side) !== 'hedge' || (side % ROSE_EVERY === 0) !== isRose) continue;
                const x = ((toPostX(sidePostA[side], cols) + toPostX(sidePostB[side], cols)) / 2) * size;
                const y = ((toPostY(sidePostA[side], cols) + toPostY(sidePostB[side], cols)) / 2) * size;
                drawFlower(alerts, x, y, size * BLOSSOM_SHARE);
                hasFlowers = true;
            }
            if (hasFlowers) alerts.fill(isRose ? ROSE_COLOR : BLOSSOM_COLOR);
        }
        for (let side = 0; side < sideCount; side++) {
            if (bindings.markAt(side) !== 'hedge') continue;
            const x = ((toPostX(sidePostA[side], cols) + toPostX(sidePostB[side], cols)) / 2) * size;
            const y = ((toPostY(sidePostA[side], cols) + toPostY(sidePostB[side], cols)) / 2) * size;
            alerts.circle(x, y, size * BLOSSOM_SHARE * HEART_SHARE);
        }
        alerts.fill(DAISY_HEART_COLOR);
    }

    /** Traces the hedge marked, on `marks`: the sides of loops closed too soon, or the rest. Returns whether there were any. */
    function traceHedge(isWrong: boolean): boolean {
        const { sideCount, cols, sidePostA, sidePostB } = puzzle!.grid;
        const size = DRAWN_SQUARE_SIZE;
        let hasHedge = false;
        for (let side = 0; side < sideCount; side++) {
            if (bindings.markAt(side) !== 'hedge' || bindings.isWrongLoopAt(side) !== isWrong) continue;
            const a = sidePostA[side];
            const b = sidePostB[side];
            marks.moveTo(toPostX(a, cols) * size, toPostY(a, cols) * size).lineTo(toPostX(b, cols) * size, toPostY(b, cols) * size);
            hasHedge = true;
        }
        return hasHedge;
    }

    /** Turns the squares inside the hedge green, in order, as far as the green has spread since the field was hedged. */
    function drawMeadow(): void {
        const { cols } = puzzle!.grid;
        const size = DRAWN_SQUARE_SIZE;
        const reached = isShowingSolved ? Math.min(meadowCells.length, Math.ceil((bloomingMs / BLOOMING_MS) * meadowCells.length)) : 0;
        if (reached < greenCount) {
            meadow.clear();
            greenCount = 0;
        }
        // Each square the green reaches is added to what is drawn already
        if (reached === greenCount) return;
        for (; greenCount < reached; greenCount++) {
            const cell = meadowCells[greenCount];
            meadow.rect((cell % cols) * size, Math.floor(cell / cols) * size, size, size);
        }
        meadow.fill(MEADOW_COLOR);
    }

    /**
     * Draws the flowers in the squares the green has reached, a colour at a
     * time, each growing from nothing as the green reaches it, with a little
     * bounce at the end. While any is growing, they are drawn every frame.
     * Then they are left as they are.
     */
    function drawFlowers(): void {
        if (!isShowingSolved) {
            if (hasFlowers) flowers.clear();
            hasFlowers = false;
            return;
        }
        if (isInFullBloom) return;
        flowers.clear();
        hasFlowers = true;
        const count = meadowCells.length;
        const radius = DRAWN_SQUARE_SIZE * FLOWER_SHARE;
        for (let pass = 0; pass <= FLOWER_COLORS.length; pass++) {
            // A pass for each colour of petals, then one for every heart
            const isHearts = pass === FLOWER_COLORS.length;
            let hasShapes = false;
            for (let i = 0; i < count; i++) {
                const grownMs = bloomingMs - (BLOOMING_MS * i) / count;
                if (grownMs <= 0) break;
                const scale = toBounce(Math.min(1, grownMs / GROWING_MS));
                for (let f = i * FLOWERS_PER_SQUARE; f < (i + 1) * FLOWERS_PER_SQUARE; f++) {
                    if (!isHearts && flowerColors[f] !== pass) continue;
                    if (isHearts) flowers.circle(flowerPoints[f * 2], flowerPoints[f * 2 + 1], radius * scale * HEART_SHARE);
                    else drawFlower(flowers, flowerPoints[f * 2], flowerPoints[f * 2 + 1], radius * scale);
                    hasShapes = true;
                }
            }
            if (hasShapes) flowers.fill(isHearts ? FLOWER_HEART_COLOR : FLOWER_COLORS[pass]);
        }
        isInFullBloom = bloomingMs >= BLOOMING_MS + GROWING_MS;
    }

    /**
     * Works out where the flowers go in the squares inside the hedge, and
     * their colours, a few to a square. Each goes at one of the places round
     * a square's edge, away from the number in its middle, nudged a little.
     * They are worked out from each square's place, so the same field always
     * flowers the same way.
     */
    function placeFlowers(cols: number): void {
        const size = DRAWN_SQUARE_SIZE;
        flowerPoints = new Float32Array(meadowCells.length * FLOWERS_PER_SQUARE * 2);
        flowerColors = new Uint8Array(meadowCells.length * FLOWERS_PER_SQUARE);
        for (let i = 0; i < meadowCells.length; i++) {
            const cell = meadowCells[i];
            let hash = hashCell(cell + FLOWER_HASH_OFFSET);
            // Each flower at its own place round the square, a step of three places on from the last
            const firstSpot = hash & 7;
            for (let k = 0; k < FLOWERS_PER_SQUARE; k++) {
                const f = i * FLOWERS_PER_SQUARE + k;
                const spot = (firstSpot + k * 3) & 7;
                hash = hashCell(hash);
                flowerPoints[f * 2] = ((cell % cols) + FLOWER_SPOTS[spot * 2] + ((hash & 15) / 15 - 0.5) * 0.08) * size;
                flowerPoints[f * 2 + 1] = (Math.floor(cell / cols) + FLOWER_SPOTS[spot * 2 + 1] + (((hash >> 4) & 15) / 15 - 0.5) * 0.08) * size;
                flowerColors[f] = (hash >>> 8) % FLOWER_COLORS.length;
            }
        }
    }

    /**
     * Follows the pointers over the window. What a press does is set as it
     * lands, and kept until every pointer is up:
     *
     * - **Gestures**: the first finger, or the mouse's left button, near a
     *   post, taps and drags through the gestures.
     * - **Tap or pan**: the first finger, or the mouse's left button, near
     *   the middle of a square. It taps the side nearest it, unless it moves
     *   a few pixels first. Then it moves the field instead.
     * - **Pan**: the mouse's right or middle button moves the field.
     * - **Pinch**: a second finger ends the first's gesture where it is. The
     *   two then move the field, by how far their middle moves, and zoom
     *   it, by how far apart they move.
     *
     * The wheel zooms about the pointer, or moves the field, as the wheel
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
            gestures?.press(toHedgerowX(x), toHedgerowY(y));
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
                // Moved too far for a tap, so the press moves the field from where it landed
                gestures?.cancel();
                press = 'pan';
                bindings.onPanned?.(x - pressX, y - pressY);
            }
            else if (press === 'pan') bindings.onPanned?.(deltaX, deltaY);
            else if (press === 'gestures' && e.pointerId === gestureId) gestures?.move(toHedgerowX(x), toHedgerowY(y));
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

    /** Where a point in the window is on the field, in squares, across and down from its top left post. */
    function toHedgerowX(x: number): number {
        return camera.centreX + (x - width / 2) / camera.zoom;
    }

    function toHedgerowY(y: number): number {
        return camera.centreY + (y - height / 2) / camera.zoom;
    }
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** The grass round the posts, a post's size, a hedge's width, an arm of a cross and its line, and the lines of the guides and the grass's edge, each as a share of a square. */
const GRASS_PAD_SHARE = 0.3;
const POST_SHARE = 0.07;
const HEDGE_SHARE = 0.2;
const CROSS_SHARE = 0.07;
const CROSS_LINE_SHARE = 0.035;
const GUIDE_SHARE = 0.02;
const EDGE_SHARE = 0.03;
/** How much of the hedge's width is its timber, inside its darker edge. */
const HEDGE_CORE_SHARE = 0.66;
/** The ring round a post that breaks a rule, and its line, as a share of a square. */
const CLASH_RING_SHARE = 0.17;
const CLASH_LINE_SHARE = 0.05;
/** The clues' size, as a share of a square. */
const CLUE_SHARE = 0.55;

/** A flower of blossom's size, how much of it is its heart, and how often a flower is a wild rose, in sides. */
const BLOSSOM_SHARE = 0.11;
const HEART_SHARE = 0.38;
const ROSE_EVERY = 3;

/** A daisy's size, as a share of a square, and how many squares in a hundred have one. */
const DAISY_SHARE = 0.075;
const DAISIES_PER_HUNDRED = 22;
/** Each clue's text, made once. */
const CLUE_TEXTS: readonly string[] = ['0', '1', '2', '3'];
/** How long the green takes to spread over the field, in ms, whatever its size, and how long each flower takes to grow, from when the green reaches it. */
const BLOOMING_MS = 1400;
const GROWING_MS = 350;

/** How many flowers each square inside the hedge grows, and a flower's size, as a share of a square. */
const FLOWERS_PER_SQUARE = 3;
const FLOWER_SHARE = 0.1;
/**
 * The places round a square a flower can go, across and down from its top
 * left corner, in squares: its corners and the middles of its sides, round
 * it in order, all away from the number in its middle.
 */
const FLOWER_SPOTS: readonly number[] = [0.2, 0.2, 0.5, 0.15, 0.8, 0.2, 0.85, 0.5, 0.8, 0.8, 0.5, 0.85, 0.2, 0.8, 0.15, 0.5];
/** Added to a square's number before its flowers' hash, so they don't land where its daisies are. */
const FLOWER_HASH_OFFSET = 7919;

/** How big a flower growing is, for how far it has grown, from 0 to 1: up past full size a little, and back, for a bounce. */
function toBounce(grown: number): number {
    const back = grown - 1;
    return 1 + 2.70158 * back * back * back + 1.70158 * back * back;
}

/** What a press on the board does, which is set as it lands. See `listenToPointers`. */
type PressKind = 'none' | 'gestures' | 'tap-or-pan' | 'pan' | 'pinch';

/** How far a press near a square's middle may move and still be a tap, in pixels: a click with a mouse, and a tap with a finger, which wobbles more. */
const CLICK_SLOP = 5;
const TAP_SLOP = 10;

/** Draws a flower of five round petals at (`x`, `y`), `radius` across, as a path on `g`, for the caller to fill. */
function drawFlower(g: Graphics, x: number, y: number, radius: number): void {
    for (let petal = 0; petal < 5; petal++) {
        const angle = (petal / 5) * Math.PI * 2 - Math.PI / 2;
        g.circle(x + Math.cos(angle) * radius * 0.55, y + Math.sin(angle) * radius * 0.55, radius * 0.5);
    }
}

/**
 * Scatters daisies in the grass, on `ground`, in some of the squares, each in
 * a corner of its square, away from the number in its middle. Where they go
 * is worked out from each square's place, so the same field always has the
 * same daisies.
 */
function scatterDaisies(ground: Graphics, rows: number, cols: number): void {
    const size = DRAWN_SQUARE_SIZE;
    const radius = size * DAISY_SHARE;
    const hearts: number[] = [];
    for (let cell = 0; cell < rows * cols; cell++) {
        const hash = hashCell(cell);
        if (hash % 100 >= DAISIES_PER_HUNDRED) continue;
        // A corner of the square, nudged a little, from the hash's other bits
        const corner = (hash >> 8) & 3;
        const x = ((cell % cols) + (corner & 1 ? 0.76 : 0.24) + (((hash >> 12) & 15) / 15 - 0.5) * 0.08) * size;
        const y = (Math.floor(cell / cols) + (corner & 2 ? 0.76 : 0.24) + (((hash >> 16) & 15) / 15 - 0.5) * 0.08) * size;
        drawFlower(ground, x, y, radius);
        hearts.push(x, y);
    }
    ground.fill({ color: DAISY_COLOR, alpha: 0.9 });
    for (let i = 0; i < hearts.length; i += 2) ground.circle(hearts[i], hearts[i + 1], radius * HEART_SHARE);
    ground.fill(DAISY_HEART_COLOR);
}

/** A well-mixed whole number from a square's place, the same every time. */
function hashCell(cell: number): number {
    let hash = Math.imul(cell + 1, 0x9e3779b1);
    hash ^= hash >>> 15;
    hash = Math.imul(hash, 0x85ebca6b);
    hash ^= hash >>> 13;
    return hash >>> 0;
}

function toPostX(post: number, cols: number): number {
    return post % (cols + 1);
}

function toPostY(post: number, cols: number): number {
    return Math.floor(post / (cols + 1));
}

/**
 * The squares inside the solution's hedge, in the order the green reaches
 * them: by how far they are from the top left, along the diagonals. A square
 * is inside if the hedge crosses the column above it an odd number of times.
 */
function listFieldCells(puzzle: HedgerowPuzzle): Int32Array {
    const { grid, solution } = puzzle;
    const { rows, cols } = grid;
    const inside: number[] = [];
    for (let diagonal = 0; diagonal < rows + cols - 1; diagonal++) {
        for (let row = Math.max(0, diagonal - cols + 1); row <= Math.min(rows - 1, diagonal); row++) {
            const col = diagonal - row;
            let crossings = 0;
            for (let r = 0; r <= row; r++) if (solution[r * cols + col] === HEDGE) crossings++;
            if (crossings % 2 === 1) inside.push(row * cols + col);
        }
    }
    return Int32Array.from(inside);
}
