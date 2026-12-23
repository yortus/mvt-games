import type { LocalStore } from '@mvtjs/game-kit/storage';
import {
    createDailyCalendar, createDailyRecords, createIntroModel, type DailyCalendar, type IntroModel, PUZZLE_LEVELS, type PuzzleLevel,
} from '../../../shared';
import { type ArchipelagoPuzzle, createArchipelagoPuzzle, readArchipelagoPuzzle } from './archipelago-puzzle';
import { ARCHIPELAGO_WALKTHROUGH, type ArchipelagoTarget } from './archipelago-walkthrough';
import { findPuzzleSeed } from './find-puzzle-seed';
import { LEVEL_SETTINGS } from './levels';
import {
    EXAMPLE_SEED, EXAMPLE_SETTINGS, FIRST_DAY, MAKING_DELAY_MS, PRACTICE_SEED, PRACTICE_SETTINGS, STARTING_LEVEL,
} from './model-constants';
import { createPuzzleModel, type PuzzleModel } from './puzzle-model';
import { readPuzzleDescription, readSavedDescription } from './puzzle-save';

// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

/**
 * What is on screen: the calendar of days to choose from, a puzzle being
 * made, or a puzzle being played. A big puzzle takes a moment to make, so
 * the screen says so while it is.
 */
export type ArchipelagoPhase = 'calendar' | 'making' | 'playing';

/**
 * A sea to bridge for each day, at each of four levels. Every player
 * gets the same puzzles on the same day, as each is made from a seed worked
 * out from its date and its level. Each puzzle's progress, and which are
 * solved, are kept between visits.
 *
 * The way in is the one every puzzle on the site has: a card that says how
 * to play, over a small sea, solved, as a player first opens the game,
 * and a walkthrough of bridging, on a practice sea, which stands in for
 * the puzzle open until it ends, and is never kept.
 */
export interface GameModel {
    /** What is on screen. It is `playing` while a walkthrough plays, wherever it was started from. */
    readonly phase: ArchipelagoPhase;
    /** The calendar of days to choose from, at each level. */
    readonly calendar: DailyCalendar<PuzzleLevel>;
    /** The puzzle being played, while one is: the practice sea while the walkthrough plays. */
    readonly puzzle: PuzzleModel | undefined;
    /** The way in: the card that says how to play, and the walkthrough. */
    readonly intro: IntroModel<PuzzleModel, ArchipelagoTarget>;
    /** The small sea the card shows, solved. */
    readonly example: ArchipelagoPuzzle;
    /** The day and level of the puzzle being played or made, or the last one played. */
    readonly puzzleDay: number;
    readonly puzzleLevel: PuzzleLevel;
    /**
     * The number of puzzles opened on this visit. It rises each time the
     * puzzle shown changes, which happens when a puzzle is opened or started
     * again, and when a walkthrough starts or ends.
     */
    readonly puzzlesOpened: number;
    /** Puzzles solved on this visit. */
    readonly puzzlesSolved: number;
    /** Whether there is a puzzle to start again: one of the calendar's, open, and not the walkthrough's practice puzzle. */
    readonly canRestartPuzzle: boolean;

    /**
     * Opens `day`'s puzzle at the calendar's level, as it was left, if the
     * day has one. A puzzle started already is made again from its save, at
     * once. One opened for the first time is made from its seed, after a
     * short wait.
     */
    openPuzzle: (day: number) => void;
    /** Puts the way in away, keeps the puzzle's progress, and goes back to the calendar. */
    closePuzzle: () => void;
    /**
     * Starts the open puzzle again, with nothing in it, and forgets its
     * progress, so it no longer counts as started until the next move. Its
     * undo history goes too. A puzzle solved already stays ticked off on the
     * calendar. Does nothing unless `canRestartPuzzle`.
     */
    restartPuzzle: () => void;
    /** Keeps the puzzle's progress now, if it changed since it was last kept, and ticks it off once it is solved. */
    keepProgress: () => void;
    update: (deltaMs: number) => void;
}

// ---------------------------------------------------------------------------
// Options
// ---------------------------------------------------------------------------

export interface GameModelOptions {
    /** Today's date where the player is, numbered from 1 January 1970. The page reads the clock, and the model takes the day it gives. */
    readonly today: number;
    /** Where the progress and the solved puzzles are kept. */
    readonly store: LocalStore;
    /** Whether the card that says how to play shows by itself as a player first opens the game. Tests and the thumbnail leave it out. */
    readonly offersIntro: boolean;
}

// ---------------------------------------------------------------------------
// Factory
// ---------------------------------------------------------------------------

/** Creates the game on the calendar, at this month, at the level chosen last. */
export function createGameModel(options: GameModelOptions): GameModel {
    const records = createDailyRecords({ store: options.store, gameId: 'archipelago', levels: PUZZLE_LEVELS });
    const calendar = createDailyCalendar({ today: options.today, firstDay: FIRST_DAY, levels: PUZZLE_LEVELS, startingLevel: STARTING_LEVEL, records });
    const intro = createIntroModel({ records, createPractice, ...ARCHIPELAGO_WALKTHROUGH });
    const example = createArchipelagoPuzzle({ seed: EXAMPLE_SEED, settings: EXAMPLE_SETTINGS });

    let phase: ArchipelagoPhase = 'calendar';
    let puzzle: PuzzleModel | undefined;
    let puzzleDay = options.today;
    let puzzleLevel = calendar.level;
    // How long the puzzle being made has waited
    let makingMs = 0;
    let keptChanges = 0;
    let puzzlesOpened = 0;
    let puzzlesSolved = 0;

    const model: GameModel = {
        // A walkthrough plays on the puzzle's screen, even one started from the calendar
        get phase() { return intro.practice === undefined ? phase : 'playing'; },
        calendar,
        get puzzle() { return intro.practice ?? puzzle; },
        intro,
        example,
        get puzzleDay() { return puzzleDay; },
        get puzzleLevel() { return puzzleLevel; },
        get puzzlesOpened() { return puzzlesOpened + intro.practiceChanges; },
        get puzzlesSolved() { return puzzlesSolved; },
        get canRestartPuzzle() { return phase === 'playing' && puzzle !== undefined && intro.practice === undefined; },
        openPuzzle(day) {
            if (phase !== 'calendar' || !calendar.isPlayable(day)) return;
            puzzleDay = day;
            puzzleLevel = calendar.level;
            const saved = records.readPuzzle(day, puzzleLevel);
            const description = readPuzzleDescription(readSavedDescription(saved));
            const started = description && readArchipelagoPuzzle(description);
            if (started === undefined) {
                makingMs = 0;
                phase = 'making';
                return;
            }
            showPuzzle(started, saved);
        },
        closePuzzle() {
            intro.close();
            if (phase === 'making') phase = 'calendar';
            if (phase !== 'playing') return;
            puzzle?.finishStroke();
            model.keepProgress();
            puzzle = undefined;
            phase = 'calendar';
        },
        restartPuzzle() {
            if (puzzle === undefined || !model.canRestartPuzzle) return;
            // A fresh copy of the same puzzle counts as opened, so the views draw it afresh
            puzzle = createPuzzleModel({ puzzle: puzzle.puzzle });
            // Nothing is kept until the player's next move, so the calendar no longer shows it started
            records.forgetPuzzle(puzzleDay, puzzleLevel);
            keptChanges = puzzle.changes;
            puzzlesOpened++;
        },
        keepProgress() {
            if (puzzle === undefined || puzzle.changes === keptChanges) return;
            keptChanges = puzzle.changes;
            records.writePuzzle(puzzleDay, puzzleLevel, puzzle.save());
            if (puzzle.isSolved && !records.isSolved(puzzleDay, puzzleLevel)) {
                records.markSolved(puzzleDay, puzzleLevel);
                puzzlesSolved++;
            }
        },
        update(deltaMs) {
            intro.update(deltaMs);
            if (phase === 'making') {
                makingMs += deltaMs;
                if (makingMs >= MAKING_DELAY_MS) {
                    showPuzzle(createArchipelagoPuzzle({ seed: findPuzzleSeed(puzzleDay, puzzleLevel), settings: LEVEL_SETTINGS[puzzleLevel] }), undefined);
                }
            }
            model.keepProgress();
        },
    };
    if (options.offersIntro) intro.showCardIfNew();
    return model;

    function showPuzzle(shown: ArchipelagoPuzzle, saved: unknown): void {
        puzzle = createPuzzleModel({ puzzle: shown, saved });
        keptChanges = puzzle.changes;
        puzzlesOpened++;
        phase = 'playing';
    }

    /** A new practice sea, the same every time, for the walkthrough. It is never kept. */
    function createPractice(): PuzzleModel {
        return createPuzzleModel({ puzzle: createArchipelagoPuzzle({ seed: PRACTICE_SEED, settings: PRACTICE_SETTINGS }) });
    }
}
