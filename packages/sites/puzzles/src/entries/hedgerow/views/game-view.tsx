/** @jsxImportSource @mvtjs/pixi */

import type { Container } from 'pixi.js';
import { Match, setRefresh, setUpdate, Switch } from '@mvtjs/pixi';
import type { SfxChip } from '@mvtjs/game-kit/sound';
import {
    CalendarView, DIM_TEXT_COLOR, INK_COLOR, IntroView, LABEL_STYLE, LEVEL_NAMES, MARGIN, PAPER_COLOR, type ScreenPoint, SMALL_STYLE, writeDate,
} from '../../../shared';
import type { GameModel, HedgerowTarget } from '../models';
import { HOW_TO_PLAY } from '../start';
import { AudioView } from './audio-view';
import { createCameraViewModel } from './camera-view-model';
import { ExampleHedgerowView } from './example-hedgerow-view';
import { PuzzleView } from './puzzle-view';
import {
    BOARD_HEIGHT, BOARD_MARGIN, BOARD_WIDTH, BOARD_X, BOARD_Y, BUTTON_HEIGHT, BUTTON_WIDTH, BUTTON_Y, MOST_SQUARE_SIZE, NARROW_BUTTON_WIDTH, SCREEN_HEIGHT,
    SCREEN_WIDTH,
} from './view-constants';

// ---------------------------------------------------------------------------
// Bindings
// ---------------------------------------------------------------------------

export interface GameViewBindings {
    model: GameModel;
    /** The chip the sound effects play on. */
    sfx: SfxChip<'audio90'>;
}

// ---------------------------------------------------------------------------
// View
// ---------------------------------------------------------------------------

/**
 * The whole screen, on paper: the calendar of days to choose from, a word
 * while a puzzle is made, or the field being hedged. Over any of them goes
 * the way in: the card that says how to play, or the walkthrough's card and
 * its arrow, over the field's screen.
 *
 * It owns the camera the field is seen from, since the walkthrough's arrow
 * needs it too, to find the targets on the field. It fits the camera to
 * each puzzle as it opens, in its update and refresh steps alike, before
 * the views after it read the camera in theirs.
 */
export function GameView(bindings: GameViewBindings): Container {
    const { model, sfx } = bindings;
    const camera = createCameraViewModel({ width: BOARD_WIDTH, height: BOARD_HEIGHT, margin: BOARD_MARGIN, mostZoom: MOST_SQUARE_SIZE });
    // The puzzle the camera was fitted to last, by the count of puzzles opened when it was. A puzzle may be open before
    // the view is made, as the thumbnail's is, so the first is fitted too
    let fittedFor = -1;
    const fitCameraWhenOpened = (): void => {
        const puzzle = model.puzzle;
        if (puzzle === undefined || model.puzzlesOpened === fittedFor) return;
        fittedFor = model.puzzlesOpened;
        camera.fit(puzzle.puzzle.grid.rows, puzzle.puzzle.grid.cols);
    };

    /** Where the walkthrough's arrow touches a target, on the field's screen: a point on the field, as the camera shows it, or the middle of the Undo button. */
    const findTargetPoint = (target: HedgerowTarget): ScreenPoint => {
        if (target.on === 'undo') {
            // The buttons are narrower for a puzzle that zooms, to make room for the zoom buttons
            const width = camera.canZoomIn || camera.canZoomOut ? NARROW_BUTTON_WIDTH : BUTTON_WIDTH;
            return { x: MARGIN + width / 2, y: BUTTON_Y + BUTTON_HEIGHT / 2 };
        }
        return { x: BOARD_X + camera.toWindowX(target.x), y: BOARD_Y + camera.toWindowY(target.y) };
    };
    return (
        <container>
            <graphics ref={(g) => g.rect(0, 0, SCREEN_WIDTH, SCREEN_HEIGHT).fill(PAPER_COLOR)} />
            {/* Fits the camera before the views after it read it. The walkthrough's arrow finds its targets in its update step */}
            <container
                ref={(c) => {
                    setUpdate(c, fitCameraWhenOpened);
                    setRefresh(c, fitCameraWhenOpened);
                }}
            />
            <Switch>
                <Match when={() => model.phase === 'calendar'}>
                    <CalendarView
                        calendar={model.calendar}
                        title="Hedgerow"
                        tagline="A quiet field to hedge every day, at four levels"
                        levelNames={LEVEL_NAMES}
                        onDayChosen={model.openPuzzle}
                        onHowToPlayPressed={model.intro.showCard}
                    />
                </Match>
                <Match when={() => model.phase === 'making'}>
                    <container>
                        <text text="Walking the fields…" x={SCREEN_WIDTH / 2} y={SCREEN_HEIGHT / 2 - 14} anchor={0.5} style={LABEL_STYLE} tint={INK_COLOR} />
                        <text
                            text={() => `${LEVEL_NAMES[model.puzzleLevel]}, ${writeDate(model.puzzleDay)}`}
                            x={SCREEN_WIDTH / 2}
                            y={SCREEN_HEIGHT / 2 + 14}
                            anchor={0.5}
                            style={SMALL_STYLE}
                            tint={DIM_TEXT_COLOR}
                        />
                    </container>
                </Match>
                <Match when={() => model.puzzle !== undefined}>
                    {() => <PuzzleView model={model} camera={camera} />}
                </Match>
            </Switch>
            <IntroView intro={model.intro} example={<ExampleHedgerowView example={model.example} />} text={HOW_TO_PLAY} findPoint={findTargetPoint} />
            <AudioView
                sfx={sfx}
                hedgesMarked={() => model.puzzle?.hedgesMarked ?? 0}
                crossesMarked={() => model.puzzle?.crossesMarked ?? 0}
                marksCleared={() => model.puzzle?.marksCleared ?? 0}
                clashesMade={() => model.puzzle?.clashesMade ?? 0}
                undosDone={() => model.puzzle?.undosDone ?? 0}
                strokeHedges={() => model.puzzle?.strokeHedges ?? 0}
                markPan={() => findMarkPan(model, camera.toWindowX)}
                puzzlesOpened={() => model.puzzlesOpened}
                puzzlesSolved={() => model.puzzlesSolved}
            />
        </container>
    );
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** Where across the window the last mark was, from -1 at the left edge to 1 at the right, from where the camera shows it. */
function findMarkPan(model: GameModel, toWindowX: (x: number) => number): number {
    const puzzle = model.puzzle;
    if (puzzle === undefined || puzzle.lastMarkedSide < 0) return 0;
    const { grid } = puzzle.puzzle;
    const side = puzzle.lastMarkedSide;
    const post = grid.sidePostA[side];
    // The middle of the side, across the field
    const x = (post % (grid.cols + 1)) + (grid.isAcross(side) ? 0.5 : 0);
    return Math.max(-1, Math.min(1, (toWindowX(x) / BOARD_WIDTH) * 2 - 1));
}
