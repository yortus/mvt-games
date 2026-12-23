import { Container, type FederatedPointerEvent, type FederatedWheelEvent, Graphics, Point, Rectangle, Text } from 'pixi.js';
import { setRefresh, setUpdate } from '@mvtjs/pixi';
import { watch } from '@mvtjs/utils';
import { CLASH_COLOR, FONT_FAMILY } from '../../../shared';
import type { ArchipelagoPuzzle, IslandState } from '../models';
import { type BoardGesturesViewModel, createBoardGesturesViewModel } from './board-gestures-view-model';
import type { DrivingSide } from './driving-side';
import { createTrafficViewModel, type TrafficViewModel } from './traffic-view-model';
import { createWheelViewModel } from './wheel-view-model';
import {
    BROKEN_CLUE_COLOR, CAR_COLORS, CLUE_COLOR, DRAWN_SQUARE_SIZE, GUIDE_COLOR, HELD_COLOR, JUNGLE_COLOR, KERB_COLOR, MET_CLUE_COLOR, RIPPLE_COLOR,
    ROAD_COLOR, ROAD_LINE_COLOR, SAND_COLOR, SEA_COLOR, SEA_EDGE_COLOR, SHALLOWS_COLOR,
} from './view-constants';

// ---------------------------------------------------------------------------
// Bindings
// ---------------------------------------------------------------------------

/** Where the sea is seen from, which the board reads every refresh. A `CameraViewModel` is one. */
export interface BoardCamera {
    /** How big a square is shown, in pixels. */
    readonly zoom: number;
    /** The point on the sea at the window's middle, in squares. */
    readonly centreX: number;
    readonly centreY: number;
}

/** A sea being bridged, or shown bridged. */
export interface BoardViewBindings {
    /** The sea. The board is built afresh for each new one. */
    puzzle: () => ArchipelagoPuzzle;
    /** The window the sea is seen through, from the board's origin, read once. */
    width: number;
    height: number;
    /** Where the sea is seen from, read once and followed every refresh. */
    camera: BoardCamera;
    bridgesAt: (link: number) => number;
    /** Whether `link` has bridges that cross another link's, which shows them in red. */
    isCrossingAt: (link: number) => boolean;
    /** Whether `link` has bridges in a group cut off from the rest, which shows them in red. */
    isCutOffAt: (link: number) => boolean;
    /** How `island`'s number stands. A number met fades, and a broken one shows in red. */
    islandStateAt: (island: number) => IslandState;
    /** Whether the sea is bridged. As it is, if there is `traffic`, cars appear and drive about it. */
    isSolved: () => boolean;
    /** The side of the road cars drive on, about the sea once it is bridged, read once. Without this binding, no cars drive. */
    traffic?: DrivingSide;
    /** A count that rises with every change to the bridges, so the board is redrawn only as they change. */
    changes: () => number;
    /** A count that rises as each puzzle opens, so a fresh copy of the same sea, started again, is redrawn too. */
    puzzlesOpened: () => number;
    /** The player dragged along `link`, from one island toward the other. Without this binding, the board ignores the pointer. */
    onDraggedAlong?: (link: number) => void;
    /** The player let go, after dragging along a link or more. */
    onDragFinished?: () => void;
    /** The player tapped `link`, or clicked it, between its islands. */
    onLinkTapped?: (link: number) => void;
    /**
     * The player moved the sea by (`deltaX`, `deltaY`) pixels. A finger or
     * the mouse dragged from the water, two fingers dragged, on a screen or
     * a touchpad, or the mouse dragged with its right or middle button.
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
 * The sea and its islands, seen through a window, as a bright, clear,
 * tropical sea, with a few ripples on it, and a faint dot at every place an
 * island could be. Each island is deep green jungle, with its number in
 * the middle, ringed by a bright sandy beach and turquoise shallows. The
 * bridges you build are little roads, one or two side by side, each with a
 * dashed line down its middle. Bridges that cross, or that cut a group of
 * islands off, are red, and so is a number with too many bridges. When
 * every island is joined, lots of tiny, brightly coloured cars appear, and
 * drive about the roads and round the islands' beaches, for as long as the
 * sea is shown.
 *
 * The whole sea is drawn once at a fixed size, a square to
 * `DRAWN_SQUARE_SIZE` pixels, and scaled and moved to the camera, so
 * zooming and moving about redraws nothing. The bridges are drawn again
 * only as they change. Only the cars are drawn every frame.
 *
 * One finger, or the mouse's left button, drags from an island to build
 * bridges, and taps the water between two islands. The gestures view model
 * decides which links, and whoever the board reports to decides what that
 * does to them. A drag from the water moves the sea instead. Two fingers
 * move and zoom it, on a screen or a touchpad, and a second finger that
 * lands during a drag ends the drag where it is. The mouse's wheel zooms. A
 * touchpad's scroll and pinch reach the page as the wheel too, and the
 * wheel view model tells them apart.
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

    // The sea shown, and what was built for it
    let puzzle: ArchipelagoPuzzle | undefined;
    let bridges = new Graphics();
    let cars = new Graphics();
    let traffic: TrafficViewModel | undefined;
    let held = new Graphics();
    let clueTexts: Text[] = [];
    let gestures: BoardGesturesViewModel | undefined;
    // The island the held ring was drawn round, or -1
    let heldIsland = -1;
    // Whether the sea shown is bridged, which starts the traffic
    let isShowingSolved = false;
    // The one `findEnds` fills in, so drawing the bridges makes no garbage
    const ends: BridgeEnds = { isAcross: true, at: 0, from: 0, to: 0 };
    build(bindings.puzzle());

    if (isInteractive) listenToPointers();
    setUpdate(view, update);
    setRefresh(view, refresh);
    return view;

    function update(deltaMs: number): void {
        // The cars start from the moment the sea is bridged
        const isSolved = bindings.isSolved();
        if (isSolved !== isShowingSolved) {
            isShowingSolved = isSolved;
            if (isSolved) traffic?.start(false);
            else traffic?.stop();
        }
        traffic?.update(deltaMs);
    }

    function refresh(): void {
        const next = bindings.puzzle();
        if (next !== puzzle) build(next);
        const w = watcher.poll();
        if (w.changes.changed || w.isSolved.changed || w.opened.changed) drawBridges();
        drawCars();
        drawHeld();
        content.scale.set(camera.zoom / DRAWN_SQUARE_SIZE);
        content.position.set(width / 2 - camera.centreX * camera.zoom, height / 2 - camera.centreY * camera.zoom);
    }

    /** Builds the board for `next`: its unchanging layers, and its numbers. */
    function build(next: ArchipelagoPuzzle): void {
        puzzle = next;
        const { chart } = next;
        const { rows, cols, islandCount, islandPlaces, clues } = chart;
        const size = DRAWN_SQUARE_SIZE;

        for (const child of content.removeChildren()) child.destroy({ children: true });
        const pad = size * SEA_PAD_SHARE;
        const sea = new Graphics()
            .roundRect(-pad, -pad, cols * size + pad * 2, rows * size + pad * 2, pad)
            .fill(SEA_COLOR)
            .stroke({ color: SEA_EDGE_COLOR, width: size * EDGE_SHARE });
        drawRipples(sea, chart.islandAt, rows, cols);
        // A faint dot at every place, so a big sea's rows and columns are easy to follow
        for (let place = 0; place < rows * cols; place++) {
            if (chart.islandAt[place] < 0) sea.circle(toPlaceX(place, cols), toPlaceY(place, cols), size * GUIDE_SHARE);
        }
        sea.fill(GUIDE_COLOR);
        for (let island = 0; island < islandCount; island++) {
            sea.circle(toPlaceX(islandPlaces[island], cols), toPlaceY(islandPlaces[island], cols), size * SHALLOWS_SHARE);
        }
        sea.fill(SHALLOWS_COLOR);
        bridges = new Graphics();
        const land = new Graphics();
        for (let island = 0; island < islandCount; island++) {
            land.circle(toPlaceX(islandPlaces[island], cols), toPlaceY(islandPlaces[island], cols), size * ISLAND_SHARE);
        }
        land.fill(SAND_COLOR);
        for (let island = 0; island < islandCount; island++) {
            traceJungle(land, toPlaceX(islandPlaces[island], cols), toPlaceY(islandPlaces[island], cols), hashPlace(islandPlaces[island]));
        }
        land.fill(JUNGLE_COLOR);
        cars = new Graphics();
        held = new Graphics();
        heldIsland = -1;
        content.addChild(sea, bridges, land, cars, held);

        clueTexts = [];
        const style = { fontFamily: FONT_FAMILY, fontSize: size * CLUE_SHARE, fontWeight: '600', fill: 0xffffff } as const;
        for (let island = 0; island < islandCount; island++) {
            const text = new Text({ text: CLUE_TEXTS[clues[island]], style });
            text.anchor.set(0.5);
            text.position.set(toPlaceX(islandPlaces[island], cols), toPlaceY(islandPlaces[island], cols));
            content.addChild(text);
            clueTexts.push(text);
        }

        const side = bindings.traffic;
        traffic = side === undefined ? undefined : createTrafficViewModel({ chart, bridgesAt: bindings.bridgesAt, colorCount: CAR_COLORS.length, side });
        if (isInteractive) {
            view.hitArea = new Rectangle(0, 0, width, height);
            view.cursor = 'crosshair';
            gestures = createBoardGesturesViewModel({
                chart,
                onDraggedAlong: (link) => bindings.onDraggedAlong?.(link),
                onDragFinished: () => bindings.onDragFinished?.(),
                onLinkTapped: (link) => bindings.onLinkTapped?.(link),
            });
        }
        // A sea bridged already shows bridged at once, with every car driving
        isShowingSolved = bindings.isSolved();
        if (isShowingSolved) traffic?.start(true);
        drawBridges();
        drawCars();
    }

    /** Draws the bridges as they stand, and tints the numbers by how they stand. */
    function drawBridges(): void {
        const { chart } = puzzle!;
        const { linkCount, islandCount } = chart;
        const isSolved = bindings.isSolved();
        bridges.clear();
        // Traced twice, for the kerbs and then the road on top, since a stroke uses up its path. The bridges that
        // break a rule are traced apart, in red
        for (let pass = 0; pass < 2; pass++) {
            const isClash = pass === 1;
            for (let layer = 0; layer < 2; layer++) {
                const isEdge = layer === 0;
                let hasBridges = false;
                for (let link = 0; link < linkCount; link++) {
                    const count = bindings.bridgesAt(link);
                    if (count === 0 || isClashAt(link, isSolved) !== isClash) continue;
                    traceBridges(link, count, isEdge);
                    hasBridges = true;
                }
                if (!hasBridges) break;
                const roadWidth = DRAWN_SQUARE_SIZE * ROAD_SHARE;
                if (isEdge) bridges.stroke({ color: KERB_COLOR, width: roadWidth });
                else bridges.stroke({ color: isClash ? CLASH_COLOR : ROAD_COLOR, width: roadWidth * ROAD_CORE_SHARE });
            }
        }
        // The dashed line down the middle of each road
        let hasDashes = false;
        for (let link = 0; link < linkCount; link++) {
            const count = bindings.bridgesAt(link);
            if (count === 0) continue;
            traceDashes(link, count);
            hasDashes = true;
        }
        if (hasDashes) bridges.stroke({ color: ROAD_LINE_COLOR, width: DRAWN_SQUARE_SIZE * DASH_WIDTH_SHARE });

        for (let island = 0; island < islandCount; island++) {
            const state = isSolved ? 'open' : bindings.islandStateAt(island);
            clueTexts[island].tint = state === 'broken' ? BROKEN_CLUE_COLOR : state === 'met' ? MET_CLUE_COLOR : CLUE_COLOR;
        }
    }

    function isClashAt(link: number, isSolved: boolean): boolean {
        return !isSolved && (bindings.isCrossingAt(link) || bindings.isCutOffAt(link));
    }

    /** Traces `link`'s roads, one or two side by side, from shore to shore. The kerbs are traced a little longer than the road, to frame its ends. */
    function traceBridges(link: number, count: number, isEdge: boolean): void {
        const ends = findEnds(link);
        const size = DRAWN_SQUARE_SIZE;
        const reach = isEdge ? 0 : size * ROAD_SHARE * (1 - ROAD_CORE_SHARE) * 0.5;
        for (let road = 0; road < count; road++) {
            const shift = count === 1 ? 0 : (road === 0 ? -1 : 1) * size * DOUBLE_SHARE;
            if (ends.isAcross) bridges.moveTo(ends.from + reach, ends.at + shift).lineTo(ends.to - reach, ends.at + shift);
            else bridges.moveTo(ends.at + shift, ends.from + reach).lineTo(ends.at + shift, ends.to - reach);
        }
    }

    /** Traces the dashes down the middle of each of `link`'s roads, as many as fit, with the gaps shared out evenly. */
    function traceDashes(link: number, count: number): void {
        const ends = findEnds(link);
        const size = DRAWN_SQUARE_SIZE;
        const dash = size * DASH_SHARE;
        const length = ends.to - ends.from;
        const dashes = Math.max(1, Math.floor(length / (dash * 2)));
        const step = length / dashes;
        for (let road = 0; road < count; road++) {
            const shift = count === 1 ? 0 : (road === 0 ? -1 : 1) * size * DOUBLE_SHARE;
            for (let i = 0; i < dashes; i++) {
                const start = ends.from + step * i + (step - dash) / 2;
                if (ends.isAcross) bridges.moveTo(start, ends.at + shift).lineTo(start + dash, ends.at + shift);
                else bridges.moveTo(ends.at + shift, start).lineTo(ends.at + shift, start + dash);
            }
        }
    }

    /** Where `link`'s roads run, in drawn pixels: from the shore of one island to the other's, along a line across or down. */
    function findEnds(link: number): BridgeEnds {
        const { cols, islandPlaces, linkIslandA, linkIslandB, linkIsAcross } = puzzle!.chart;
        const a = islandPlaces[linkIslandA[link]];
        const b = islandPlaces[linkIslandB[link]];
        const isAcross = linkIsAcross[link] === 1;
        const shore = DRAWN_SQUARE_SIZE * ISLAND_SHARE * 0.8;
        ends.isAcross = isAcross;
        ends.at = isAcross ? toPlaceY(a, cols) : toPlaceX(a, cols);
        ends.from = (isAcross ? toPlaceX(a, cols) : toPlaceY(a, cols)) + shore;
        ends.to = (isAcross ? toPlaceX(b, cols) : toPlaceY(b, cols)) - shore;
        return ends;
    }

    /** Draws the cars where they are, a colour at a time, each a little box facing the way it drives. */
    function drawCars(): void {
        cars.clear();
        if (traffic === undefined || traffic.carCount === 0) return;
        const size = DRAWN_SQUARE_SIZE;
        const halfLength = size * CAR_LENGTH_SHARE * 0.5;
        const halfWidth = size * CAR_WIDTH_SHARE * 0.5;
        for (let colour = 0; colour < CAR_COLORS.length; colour++) {
            let hasCars = false;
            for (let car = 0; car < traffic.carCount; car++) {
                if (!traffic.isShown(car) || traffic.carColor(car) !== colour) continue;
                const x = traffic.carX(car) * size;
                const y = traffic.carY(car) * size;
                const cos = Math.cos(traffic.carAngle(car));
                const sin = Math.sin(traffic.carAngle(car));
                // The four corners, along the way it faces and across it
                cars.moveTo(x + cos * halfLength - sin * halfWidth, y + sin * halfLength + cos * halfWidth)
                    .lineTo(x + cos * halfLength + sin * halfWidth, y + sin * halfLength - cos * halfWidth)
                    .lineTo(x - cos * halfLength + sin * halfWidth, y - sin * halfLength - cos * halfWidth)
                    .lineTo(x - cos * halfLength - sin * halfWidth, y - sin * halfLength + cos * halfWidth)
                    .closePath();
                hasCars = true;
            }
            if (hasCars) cars.fill(CAR_COLORS[colour]);
        }
    }

    /** Rings the island a drag is at, so the player sees where the next bridge starts. */
    function drawHeld(): void {
        const island = gestures?.island ?? -1;
        if (island === heldIsland) return;
        heldIsland = island;
        held.clear();
        if (island < 0) return;
        const { cols, islandPlaces } = puzzle!.chart;
        held.circle(toPlaceX(islandPlaces[island], cols), toPlaceY(islandPlaces[island], cols), DRAWN_SQUARE_SIZE * HELD_SHARE)
            .stroke({ color: HELD_COLOR, width: DRAWN_SQUARE_SIZE * HELD_LINE_SHARE, alpha: 0.9 });
    }

    /**
     * Follows the pointers over the window. What a press does is set as it
     * lands, and kept until every pointer is up:
     *
     * - **Drag**: the first finger, or the mouse's left button, on an island
     *   drags from it through the gestures.
     * - **Tap or pan**: the first finger, or the mouse's left button, on the
     *   water. It taps the link nearest it, unless it moves a few pixels
     *   first. Then it moves the sea instead.
     * - **Pan**: the mouse's right or middle button moves the sea.
     * - **Pinch**: a second finger ends the first's gesture where it is. The
     *   two then move the sea, by how far their middle moves, and zoom it,
     *   by how far apart they move.
     *
     * The wheel zooms about the pointer, or moves the sea, as the wheel view
     * model says.
     */
    function listenToPointers(): void {
        view.eventMode = 'static';
        // Where each pointer held down was last, in the window's pixels
        const heldPointers = new Map<number, Point>();
        const point = new Point();
        const wheel = createWheelViewModel();
        let press: PressKind = 'none';
        let slop = 0;
        let gestureId: number | undefined;
        // Where a press that may yet be a tap landed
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
            if (isMouse && heldPointers.size > 0) return;
            if (!isMouse && heldPointers.size >= 2) return;
            heldPointers.set(e.pointerId, new Point(x, y));
            if (isMouse && e.button !== 0) {
                press = 'pan';
                isStoppingMenu = e.button === 2;
                return;
            }
            if (heldPointers.size === 2) {
                // A second finger: the first's gesture ends where it is, and the two move and zoom from here
                gestureId = undefined;
                gestures?.cancel();
                press = 'pinch';
                measurePinch();
                return;
            }
            gestureId = e.pointerId;
            press = gestures?.press(toSeaX(x), toSeaY(y)) === true ? 'drag' : 'tap-or-pan';
            slop = isMouse ? CLICK_SLOP : TAP_SLOP;
            pressX = x;
            pressY = y;
        });
        view.on('globalpointermove', (e: FederatedPointerEvent) => {
            const last = heldPointers.get(e.pointerId);
            if (last === undefined) return;
            const { x, y } = e.getLocalPosition(view, point);
            const deltaX = x - last.x;
            const deltaY = y - last.y;
            last.set(x, y);
            if (press === 'tap-or-pan' && Math.hypot(x - pressX, y - pressY) > slop) {
                // Moved too far for a tap, so the press moves the sea from where it landed
                press = 'pan';
                bindings.onPanned?.(x - pressX, y - pressY);
            }
            else if (press === 'pan') bindings.onPanned?.(deltaX, deltaY);
            else if (press === 'drag' && e.pointerId === gestureId) gestures?.move(toSeaX(x), toSeaY(y));
            else if (press === 'pinch' && heldPointers.size === 2) {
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
            if (heldPointers.has(e.pointerId)) releaseAll();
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
            if (!heldPointers.delete(e.pointerId)) return;
            if (e.pointerId === gestureId) {
                gestureId = undefined;
                if (press === 'drag') gestures?.release();
                // A press on the water that didn't move is a tap
                else if (press === 'tap-or-pan') gestures?.tap(toSeaX(pressX), toSeaY(pressY));
            }
            // A finger left behind after a pinch does nothing until every finger is up
            lastSpread = 0;
            if (heldPointers.size === 0) press = 'none';
        }

        function releaseAll(): void {
            if (heldPointers.size === 0) return;
            heldPointers.clear();
            if (gestureId !== undefined) gestures?.cancel();
            gestureId = undefined;
            press = 'none';
            lastSpread = 0;
        }

        /** Measures where the middle of the two fingers is, and how far apart they are. */
        function measurePinch(): void {
            let first: Point | undefined;
            for (const p of heldPointers.values()) {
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

    /** Where a point in the window is on the sea, in squares, across and down from its top left corner. */
    function toSeaX(x: number): number {
        return camera.centreX + (x - width / 2) / camera.zoom;
    }

    function toSeaY(y: number): number {
        return camera.centreY + (y - height / 2) / camera.zoom;
    }
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** Where a link's roads run, in drawn pixels: along a line across or down, at `at`, from `from` to `to`. */
interface BridgeEnds {
    isAcross: boolean;
    at: number;
    from: number;
    to: number;
}

/** The sea round the places, an island's size, with its beach, and its shallows, and the dots and the sea's edge, each as a share of a square. */
const SEA_PAD_SHARE = 0.25;
const ISLAND_SHARE = 0.42;
const SHALLOWS_SHARE = 0.53;
const GUIDE_SHARE = 0.035;
const EDGE_SHARE = 0.03;
/** A road's width, with its kerbs, how much of it is road, inside its kerbs, and how far a double bridge's two roads are from its middle, each as a share of a square. */
const ROAD_SHARE = 0.17;
const ROAD_CORE_SHARE = 0.72;
const DOUBLE_SHARE = 0.11;
/** A dash down a road's middle, its length and its width, as a share of a square. */
const DASH_SHARE = 0.065;
const DASH_WIDTH_SHARE = 0.016;
/** The ring round the island a drag is at, and its line, as a share of a square. */
const HELD_SHARE = 0.48;
const HELD_LINE_SHARE = 0.05;
/** The numbers' size, as a share of a square. */
const CLUE_SHARE = 0.52;

/**
 * The jungle in an island's middle, as a share of a square: a round, and the
 * clumps of trees round its edge, how many, how big, and how far out.
 */
const JUNGLE_SHARE = 0.22;
const CLUMP_COUNT = 12;
const CLUMP_SHARE = 0.065;
const CLUMP_REACH_SHARE = 0.215;

/** A car's length and width, as a share of a square. */
const CAR_LENGTH_SHARE = 0.14;
const CAR_WIDTH_SHARE = 0.08;

/** A ripple's width, as a share of a square, and how many places in a hundred have one. */
const RIPPLE_SHARE = 0.16;
const RIPPLES_PER_HUNDRED = 30;
/** Each number's text, made once. */
const CLUE_TEXTS: readonly string[] = ['0', '1', '2', '3', '4', '5', '6', '7', '8'];

/** What a press on the board does, which is set as it lands. See `listenToPointers`. */
type PressKind = 'none' | 'drag' | 'tap-or-pan' | 'pan' | 'pinch';

/** How far a press on the water may move and still be a tap, in pixels: a click with a mouse, and a tap with a finger, which wobbles more. */
const CLICK_SLOP = 5;
const TAP_SLOP = 10;

/**
 * Traces an island's jungle at (`x`, `y`), on `g`, for the caller to fill: a
 * round with clumps of trees bulging from its edge. `hash` turns the clumps,
 * so the islands don't all look the same.
 */
function traceJungle(g: Graphics, x: number, y: number, hash: number): void {
    const size = DRAWN_SQUARE_SIZE;
    g.circle(x, y, size * JUNGLE_SHARE);
    const turn = ((hash & 255) / 255) * Math.PI * 2;
    for (let clump = 0; clump < CLUMP_COUNT; clump++) {
        const angle = turn + (clump / CLUMP_COUNT) * Math.PI * 2;
        // Every other clump a little bigger
        const radius = size * CLUMP_SHARE * (clump % 2 === 0 ? 1.1 : 0.9);
        g.circle(x + Math.cos(angle) * size * CLUMP_REACH_SHARE, y + Math.sin(angle) * size * CLUMP_REACH_SHARE, radius);
    }
}

/**
 * Draws a few ripples on `sea`, each two shallow arcs, one over the other.
 * A ripple sits at the corner where four places meet, and only where none
 * of the four is an island, so it keeps clear of the islands. Where they go
 * is worked out from each place, so the same sea always has the same
 * ripples.
 */
function drawRipples(sea: Graphics, islandAt: Readonly<Int32Array>, rows: number, cols: number): void {
    const size = DRAWN_SQUARE_SIZE;
    const half = size * RIPPLE_SHARE;
    for (let place = 0; place < rows * cols; place++) {
        const hash = hashPlace(place);
        const col = place % cols;
        const row = Math.floor(place / cols);
        if (hash % 100 >= RIPPLES_PER_HUNDRED || col === cols - 1 || row === rows - 1) continue;
        if (islandAt[place] >= 0 || islandAt[place + 1] >= 0 || islandAt[place + cols] >= 0 || islandAt[place + cols + 1] >= 0) continue;
        // Halfway between this place and the ones to its right and below, nudged a little, from the hash's other bits
        const x = (col + 1 + (((hash >> 12) & 15) / 15 - 0.5) * 0.2) * size;
        const y = (row + 1 + (((hash >> 16) & 15) / 15 - 0.5) * 0.2) * size;
        for (let arc = 0; arc < 2; arc++) {
            const lift = arc * size * 0.07;
            const shift = arc * half * 0.6;
            sea.moveTo(x - half + shift, y - lift).quadraticCurveTo(x + shift, y - lift - size * 0.06, x + half + shift, y - lift);
        }
    }
    sea.stroke({ color: RIPPLE_COLOR, width: size * 0.03, cap: 'round' });
}

/** A well-mixed whole number from a place, the same every time. */
function hashPlace(place: number): number {
    let hash = Math.imul(place + 1, 0x9e3779b1);
    hash ^= hash >>> 15;
    hash = Math.imul(hash, 0x85ebca6b);
    hash ^= hash >>> 13;
    return hash >>> 0;
}

/** The middle of `place`, in drawn pixels. */
function toPlaceX(place: number, cols: number): number {
    return ((place % cols) + 0.5) * DRAWN_SQUARE_SIZE;
}

function toPlaceY(place: number, cols: number): number {
    return (Math.floor(place / cols) + 0.5) * DRAWN_SQUARE_SIZE;
}
