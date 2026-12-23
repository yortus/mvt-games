/** @jsxImportSource @mvtjs/pixi */

import type { Container } from 'pixi.js';
import { createComputed } from '@mvtjs/utils';
import { ButtonView, DIM_TEXT_COLOR, INK_COLOR, LABEL_STYLE, LEVEL_NAMES, MARGIN, SMALL_STYLE, writeDate } from '../../../shared';
import type { GameModel, PuzzleModel } from '../models';
import { BoardView } from './board-view';
import type { CameraViewModel } from './camera-view-model';
import type { DrivingSide } from './driving-side';
import {
    BACK_WIDTH, BAR_BUTTON_HEIGHT, BAR_Y, BOARD_HEIGHT, BOARD_WIDTH, BOARD_X, BOARD_Y, BUTTON_GAP, BUTTON_HEIGHT, BUTTON_WIDTH, BUTTON_Y,
    FINISHED_TEXT_COLOR, HINT_Y, NARROW_BUTTON_WIDTH, SCREEN_WIDTH, ZOOM_BUTTON_SIZE, ZOOM_OUT_X,
} from './view-constants';

// ---------------------------------------------------------------------------
// Bindings
// ---------------------------------------------------------------------------

export interface PuzzleViewBindings {
    /** The game, which has a puzzle open whenever this view shows. */
    model: GameModel;
    /** Where the sea is seen from. The game's view owns it, and fits it to each puzzle as it opens. */
    camera: CameraViewModel;
    /** The side of the road the cars drive on, once the sea is bridged, read once. */
    drivingSide: DrivingSide;
}

// ---------------------------------------------------------------------------
// View
// ---------------------------------------------------------------------------

/**
 * The puzzle's screen: the way back to the calendar, the puzzle's date and
 * level, the sea in its window, and buttons under it, for undo and how to
 * play, and to zoom a big sea. A line of help along the bottom says how to
 * build bridges, and that the sea is bridged once it is. The practice sea
 * of a walkthrough says so in place of its date.
 *
 * A drag along a link, or a tap between its islands, adds a bridge to it,
 * and a third clears it. A drag is one stroke, undone as one.
 */
export function PuzzleView(bindings: PuzzleViewBindings): Container {
    const { model, camera, drivingSide } = bindings;
    // The view shows only while a puzzle is open, so its bindings never run without one
    const puzzle = (): PuzzleModel => model.puzzle!;
    const isPractice = (): boolean => model.intro.practice !== undefined;
    const dateText = createComputed({
        watch: { day: () => model.puzzleDay, isPractice },
        compute: ({ day, isPractice: practising }) => (practising ? 'Practice sea' : writeDate(day)),
    });
    const levelText = createComputed({
        watch: { level: () => model.puzzleLevel, isPractice },
        compute: ({ level, isPractice: practising }) => (practising ? 'Nothing here is kept' : `${LEVEL_NAMES[level]} sea`),
    });
    const isSolved = (): boolean => puzzle().isSolved;
    const hintText = createComputed({ watch: isSolved, compute: writeHint });
    // Each bridge added to a link takes it from none to one, one to two, and two back to none
    const addBridge = (link: number): void => puzzle().setBridges(link, (puzzle().bridgesAt(link) + 1) % 3);
    const addBridgeInStroke = (link: number): void => {
        puzzle().startStroke();
        addBridge(link);
    };
    // A big puzzle zooms, and a small one fits the window, so this never changes while a puzzle is open
    const isZoomable = (): boolean => camera.canZoomIn || camera.canZoomOut;

    return (
        <container>
            <ButtonView
                x={MARGIN}
                y={BAR_Y}
                width={BACK_WIDTH}
                height={BAR_BUTTON_HEIGHT}
                label="‹ Calendar"
                onPressed={model.closePuzzle}
            />
            <text text={dateText} x={SCREEN_WIDTH - MARGIN} y={BAR_Y + 12} anchorX={1} anchorY={0.5} style={LABEL_STYLE} tint={INK_COLOR} />
            <text text={levelText} x={SCREEN_WIDTH - MARGIN} y={BAR_Y + 34} anchorX={1} anchorY={0.5} style={SMALL_STYLE} tint={DIM_TEXT_COLOR} />
            <container x={BOARD_X} y={BOARD_Y}>
                <BoardView
                    puzzle={() => puzzle().puzzle}
                    width={BOARD_WIDTH}
                    height={BOARD_HEIGHT}
                    camera={camera}
                    bridgesAt={(link) => puzzle().bridgesAt(link)}
                    isCrossingAt={(link) => puzzle().isCrossingAt(link)}
                    isCutOffAt={(link) => puzzle().isCutOffAt(link)}
                    islandStateAt={(island) => puzzle().islandStateAt(island)}
                    isSolved={isSolved}
                    traffic={drivingSide}
                    changes={() => puzzle().changes}
                    puzzlesOpened={() => model.puzzlesOpened}
                    onDraggedAlong={addBridgeInStroke}
                    onDragFinished={() => puzzle().finishStroke()}
                    onLinkTapped={addBridge}
                    onPanned={camera.panBy}
                    onZoomed={camera.zoomAt}
                />
            </container>
            {/* The buttons under the window. A puzzle that zooms has the zoom buttons there too, so the others are narrower */}
            <container visible={() => !isZoomable()}>{ButtonRowView(BUTTON_WIDTH)}</container>
            <container visible={isZoomable}>
                {ButtonRowView(NARROW_BUTTON_WIDTH)}
                <ButtonView
                    x={ZOOM_OUT_X}
                    y={BUTTON_Y}
                    width={ZOOM_BUTTON_SIZE}
                    height={BUTTON_HEIGHT}
                    label="−"
                    labelSize={26}
                    isEnabled={() => camera.canZoomOut}
                    onPressed={() => camera.zoomAt(1 / ZOOM_STEP, BOARD_WIDTH / 2, BOARD_HEIGHT / 2)}
                />
                <ButtonView
                    x={ZOOM_OUT_X + ZOOM_BUTTON_SIZE + BUTTON_GAP}
                    y={BUTTON_Y}
                    width={ZOOM_BUTTON_SIZE}
                    height={BUTTON_HEIGHT}
                    label="+"
                    labelSize={26}
                    isEnabled={() => camera.canZoomIn}
                    onPressed={() => camera.zoomAt(ZOOM_STEP, BOARD_WIDTH / 2, BOARD_HEIGHT / 2)}
                />
            </container>
            <text
                text={hintText}
                x={SCREEN_WIDTH / 2}
                y={HINT_Y}
                anchor={0.5}
                style={SMALL_STYLE}
                tint={() => (isSolved() ? FINISHED_TEXT_COLOR : DIM_TEXT_COLOR)}
            />
        </container>
    );

    /** Undo and how to play, side by side under the window, each `width` wide. */
    function ButtonRowView(width: number): Container {
        return (
            <container>
                <ButtonView
                    x={MARGIN}
                    y={BUTTON_Y}
                    width={width}
                    height={BUTTON_HEIGHT}
                    label="Undo"
                    isEnabled={() => !isSolved() && puzzle().undoCount > 0}
                    onPressed={() => puzzle().undo()}
                />
                <ButtonView
                    x={MARGIN + width + BUTTON_GAP}
                    y={BUTTON_Y}
                    width={width}
                    height={BUTTON_HEIGHT}
                    label="How to play"
                    onPressed={model.intro.showCard}
                />
            </container>
        );
    }
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** How much a zoom button zooms. */
const ZOOM_STEP = 1.5;

/** The line of help, for what is going on. */
function writeHint(isSolved: boolean): string {
    if (isSolved) return 'Every island is joined! It\'s ticked off on the calendar.';
    return 'Drag from island to island to build a bridge. Again to double it, again to clear it.';
}
