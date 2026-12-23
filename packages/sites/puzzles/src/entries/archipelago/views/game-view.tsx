/** @jsxImportSource @mvtjs/pixi */

import type { Container } from 'pixi.js';
import { Match, setRefresh, setUpdate, Switch } from '@mvtjs/pixi';
import type { SfxChip } from '@mvtjs/game-kit/sound';
import {
    CalendarView, DIM_TEXT_COLOR, INK_COLOR, IntroView, LABEL_STYLE, LEVEL_NAMES, MARGIN, PAPER_COLOR, type ScreenPoint, SMALL_STYLE, writeDate,
} from '../../../shared';
import type { ArchipelagoTarget, GameModel } from '../models';
import { HOW_TO_PLAY } from '../start';
import { AudioView } from './audio-view';
import { createCameraViewModel } from './camera-view-model';
import type { DrivingSide } from './driving-side';
import { ExampleArchipelagoView } from './example-archipelago-view';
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
    /** The side of the road the cars drive on, once a sea is bridged, read once. */
    drivingSide: DrivingSide;
}

// ---------------------------------------------------------------------------
// View
// ---------------------------------------------------------------------------

/**
 * The whole screen, on paper: the calendar of days to choose from, a word
 * while a puzzle is made, or the sea being bridged. Over any of them goes
 * the way in: the card that says how to play, or the walkthrough's card and
 * its arrow, over the sea's screen.
 *
 * It owns the camera the sea is seen from, since the walkthrough's arrow
 * needs it too, to find the targets on the sea. It fits the camera to
 * each puzzle as it opens, in its update and refresh steps alike, before
 * the views after it read the camera in theirs.
 */
export function GameView(bindings: GameViewBindings): Container {
    const { model, sfx, drivingSide } = bindings;
    const camera = createCameraViewModel({ width: BOARD_WIDTH, height: BOARD_HEIGHT, margin: BOARD_MARGIN, mostZoom: MOST_SQUARE_SIZE });
    // The puzzle the camera was fitted to last, by the count of puzzles opened when it was. A puzzle may be open before
    // the view is made, as the thumbnail's is, so the first is fitted too
    let fittedFor = -1;
    const fitCameraWhenOpened = (): void => {
        const puzzle = model.puzzle;
        if (puzzle === undefined || model.puzzlesOpened === fittedFor) return;
        fittedFor = model.puzzlesOpened;
        camera.fit(puzzle.puzzle.chart.rows, puzzle.puzzle.chart.cols);
    };

    /** Where the walkthrough's arrow touches a target, on the sea's screen: a point on the sea, as the camera shows it, or the middle of the Undo button. */
    const findTargetPoint = (target: ArchipelagoTarget): ScreenPoint => {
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
                        title="Archipelago"
                        tagline="A calm sea to bridge every day, at four levels"
                        levelNames={LEVEL_NAMES}
                        onDayChosen={model.openPuzzle}
                        onHowToPlayPressed={model.intro.showCard}
                    />
                </Match>
                <Match when={() => model.phase === 'making'}>
                    <container>
                        <text text="Charting the islands…" x={SCREEN_WIDTH / 2} y={SCREEN_HEIGHT / 2 - 14} anchor={0.5} style={LABEL_STYLE} tint={INK_COLOR} />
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
                    {() => <PuzzleView model={model} camera={camera} drivingSide={drivingSide} />}
                </Match>
            </Switch>
            <IntroView intro={model.intro} example={<ExampleArchipelagoView example={model.example} />} text={HOW_TO_PLAY} findPoint={findTargetPoint} />
            <AudioView
                sfx={sfx}
                bridgesBuilt={() => model.puzzle?.bridgesBuilt ?? 0}
                linksCleared={() => model.puzzle?.linksCleared ?? 0}
                clashesMade={() => model.puzzle?.clashesMade ?? 0}
                undosDone={() => model.puzzle?.undosDone ?? 0}
                strokeBridges={() => model.puzzle?.strokeBridges ?? 0}
                lastBridges={() => findLastBridges(model)}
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

/** Where across the window the last change was, from -1 at the left edge to 1 at the right, from where the camera shows it. */
function findMarkPan(model: GameModel, toWindowX: (x: number) => number): number {
    const puzzle = model.puzzle;
    if (puzzle === undefined || puzzle.lastChangedLink < 0) return 0;
    const { chart } = puzzle.puzzle;
    const link = puzzle.lastChangedLink;
    // The middle of the link, across the sea
    const a = chart.islandPlaces[chart.linkIslandA[link]] % chart.cols;
    const b = chart.islandPlaces[chart.linkIslandB[link]] % chart.cols;
    const x = (a + b) / 2 + 0.5;
    return Math.max(-1, Math.min(1, (toWindowX(x) / BOARD_WIDTH) * 2 - 1));
}

/** How many bridges the link changed last has, or 0. */
function findLastBridges(model: GameModel): number {
    const puzzle = model.puzzle;
    return puzzle === undefined || puzzle.lastChangedLink < 0 ? 0 : puzzle.bridgesAt(puzzle.lastChangedLink);
}
