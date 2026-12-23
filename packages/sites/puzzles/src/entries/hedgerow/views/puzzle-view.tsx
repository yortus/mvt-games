/** @jsxImportSource @mvtjs/pixi */

import type { Container } from 'pixi.js';
import { createComputed } from '@mvtjs/utils';
import { ButtonView, DIM_TEXT_COLOR, INK_COLOR, LABEL_STYLE, LEVEL_NAMES, MARGIN, SMALL_STYLE, writeDate } from '../../../shared';
import type { GameModel, PuzzleModel } from '../models';
import { BoardView } from './board-view';
import type { CameraViewModel } from './camera-view-model';
import { createStrokeViewModel } from './stroke-view-model';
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
    /** Where the field is seen from. The game's view owns it, and fits it to each puzzle as it opens. */
    camera: CameraViewModel;
}

// ---------------------------------------------------------------------------
// View
// ---------------------------------------------------------------------------

/**
 * The puzzle's screen: the way back to the calendar, the puzzle's date and
 * level, the field in its window, and buttons under it, for undo and how
 * to play, and to zoom a big field. A line of help along the bottom says
 * how to hedge, and that the field is hedged once it is. The practice
 * field of a walkthrough says so in place of its date.
 */
export function PuzzleView(bindings: PuzzleViewBindings): Container {
    const { model, camera } = bindings;
    // The view shows only while a puzzle is open, so its bindings never run without one
    const puzzle = (): PuzzleModel => model.puzzle!;
    const isPractice = (): boolean => model.intro.practice !== undefined;
    const dateText = createComputed({
        watch: { day: () => model.puzzleDay, isPractice },
        compute: ({ day, isPractice: practising }) => (practising ? 'Practice field' : writeDate(day)),
    });
    const levelText = createComputed({
        watch: { level: () => model.puzzleLevel, isPractice },
        compute: ({ level, isPractice: practising }) => (practising ? 'Nothing here is kept' : `${LEVEL_NAMES[level]} field`),
    });
    const isSolved = (): boolean => puzzle().isSolved;
    const hintText = createComputed({ watch: isSolved, compute: writeHint });
    // What a drag does to the sides it goes along
    const stroke = createStrokeViewModel({
        markAt: (side) => puzzle().markAt(side),
        onStrokeStarted: () => puzzle().startStroke(),
        onSideMarked: (side, mark) => puzzle().mark(side, mark),
        onStrokeFinished: () => puzzle().finishStroke(),
    });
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
                    markAt={(side) => puzzle().markAt(side)}
                    isClashAt={(post) => puzzle().isClashAt(post)}
                    isWrongLoopAt={(side) => puzzle().isWrongLoopAt(side)}
                    clueStateAt={(cell) => puzzle().clueStateAt(cell)}
                    isInsideAt={(cell) => puzzle().isInsideAt(cell)}
                    isSolved={isSolved}
                    changes={() => puzzle().changes}
                    puzzlesOpened={() => model.puzzlesOpened}
                    onDraggedAlong={stroke.markAlong}
                    onDragFinished={stroke.finish}
                    onSideTapped={(side) => puzzle().mark(side, puzzle().markAt(side) === 'cross' ? 'unknown' : 'cross')}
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
    if (isSolved) return 'The hedge is in blossom! It\'s ticked off on the calendar.';
    return 'Drag from post to post to plant hedge. Tap between two posts to cross it out.';
}
