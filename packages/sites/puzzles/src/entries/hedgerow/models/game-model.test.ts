import { describe, expect, it } from 'vitest';
import { createMemoryStore } from '@mvtjs/game-kit/storage';
import type { LocalStore } from '@mvtjs/game-kit/storage';
import { toDayNumber } from '../../../shared';
import { createGameModel, type GameModel } from './game-model';
import { LEVEL_SETTINGS } from './levels';
import { MAKING_DELAY_MS, STARTING_LEVEL } from './model-constants';
import { describePuzzle } from './puzzle-save';
import { HEDGE } from './side-states';

// Today is Friday 30 October 2026 in every test.

const TODAY = toDayNumber({ year: 2026, month: 10, day: 30 });

describe('GameModel', () => {
    it('starts on the calendar, at the level a new player starts on', () => {
        const model = createModel();
        expect(model.phase).toBe('calendar');
        expect(model.calendar.level).toBe(STARTING_LEVEL);
    });

    it('makes a day\'s puzzle at the calendar\'s level after a short wait, but none after today', () => {
        const model = createModel();
        model.openPuzzle(TODAY + 1);
        expect(model.phase).toBe('calendar');
        model.calendar.chooseLevel('medium');
        model.openPuzzle(TODAY);
        expect(model.phase).toBe('making');
        model.update(0);
        expect(model.phase).toBe('making');
        model.update(MAKING_DELAY_MS);
        expect(model.phase).toBe('playing');
        expect(model.puzzleLevel).toBe('medium');
        expect(model.puzzle?.puzzle.grid.rows).toBe(LEVEL_SETTINGS.medium.rows);
    });

    it('goes back to the calendar if closed while it makes a puzzle', () => {
        const model = createModel();
        model.openPuzzle(TODAY);
        model.closePuzzle();
        model.update(MAKING_DELAY_MS);
        expect([model.phase, model.puzzle]).toEqual(['calendar', undefined]);
    });

    it('gives every player the same puzzle for a day and level, and a different one for each level and day', () => {
        const puzzleOf = (day: number, level: 'easy' | 'medium'): string => {
            const model = createModel();
            model.calendar.chooseLevel(level);
            open(model, day);
            return model.puzzle === undefined ? '' : describePuzzle(model.puzzle.puzzle);
        };
        expect(puzzleOf(TODAY, 'easy')).toBe(puzzleOf(TODAY, 'easy'));
        expect(puzzleOf(TODAY, 'easy')).not.toBe(puzzleOf(TODAY, 'medium'));
        expect(puzzleOf(TODAY, 'easy')).not.toBe(puzzleOf(TODAY - 1, 'easy'));
    });

    it('keeps a puzzle\'s progress, opens it again at once from its save, and ticks it off once solved', () => {
        const store = createMemoryStore();
        const model = createModel(store);
        open(model, TODAY - 2);
        model.puzzle!.mark(0, 'cross');
        model.update(16);
        expect(model.calendar.isStarted(TODAY - 2)).toBe(true);

        const next = createModel(store);
        next.openPuzzle(TODAY - 2);
        expect(next.phase).toBe('playing');
        expect(next.puzzle?.markAt(0)).toBe('cross');
        solve(next);
        next.closePuzzle();
        expect(next.puzzlesSolved).toBe(1);
        expect(next.calendar.isSolved(TODAY - 2)).toBe(true);
    });

    it('starts the open puzzle again, and forgets it was started, but not that it was solved', () => {
        const model = createModel();
        open(model, TODAY);
        solve(model);
        model.update(16);
        model.restartPuzzle();
        expect([model.puzzle?.changes, model.puzzle?.isSolved]).toEqual([0, false]);
        expect(model.calendar.isSolved(TODAY)).toBe(true);
        // One not solved, started again and left, is no longer started
        model.closePuzzle();
        open(model, TODAY - 3);
        model.puzzle!.mark(0, 'cross');
        model.update(16);
        model.restartPuzzle();
        model.closePuzzle();
        expect(model.calendar.isStarted(TODAY - 3)).toBe(false);
    });

    it('plays a walkthrough from the calendar on the puzzle screen, and goes back to the calendar as it ends', () => {
        const model = createModel(createMemoryStore(), true);
        expect(model.intro.phase).toBe('card');
        model.intro.startWalkthrough();
        expect(model.phase).toBe('playing');
        expect(model.canRestartPuzzle).toBe(false);
        model.intro.close();
        expect(model.phase).toBe('calendar');
    });
});

function createModel(store: LocalStore = createMemoryStore(), offersIntro = false): GameModel {
    return createGameModel({ today: TODAY, store, offersIntro });
}

/** Opens `day`'s puzzle, and waits while it is made. */
function open(model: GameModel, day: number): void {
    model.openPuzzle(day);
    model.update(MAKING_DELAY_MS);
}

/** Hedges every side of the open puzzle's solution, in one stroke. */
function solve(model: GameModel): void {
    const puzzle = model.puzzle!;
    const { solution } = puzzle.puzzle;
    puzzle.startStroke();
    for (let side = 0; side < solution.length; side++) if (solution[side] === HEDGE) puzzle.mark(side, 'hedge');
    puzzle.finishStroke();
}
