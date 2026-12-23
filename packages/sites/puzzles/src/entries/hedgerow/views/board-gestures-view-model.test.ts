import { describe, expect, it } from 'vitest';
import { createHedgerowPuzzle, LEVEL_SETTINGS } from '../models';
import { createBoardGesturesViewModel } from './board-gestures-view-model';

// Positions are in squares from the field's top left post: (1, 1) is the post at the top left square's lower right
// corner, and (0.5, 0.5) that square's middle.

const { grid } = createHedgerowPuzzle({ seed: 1, settings: LEVEL_SETTINGS.easy });
const posts = grid.cols + 1;

describe('BoardGesturesViewModel', () => {
    it('goes along the sides a drag from a post follows, from post to post, the border\'s included', () => {
        const board = createBoard();
        drag(board, [[0.05, 0.1], [1, 0], [1, 1], [1.02, 1.98]]);
        expect(board.events).toEqual([
            `along ${grid.sideAlong(0, 1)}`, `along ${grid.sideAlong(1, 1 + posts)}`, `along ${grid.sideAlong(1 + posts, 1 + posts * 2)}`, 'finish',
        ]);
    });

    it('goes over no sides in a drag from a square\'s middle, and taps none either', () => {
        const board = createBoard();
        drag(board, [[0.5, 0.5], [1.5, 0.5], [1.5, 1.5]]);
        expect(board.events).toEqual(['finish']);
    });

    it('taps the side nearest a tap, and nothing for a tap in the middle of a square', () => {
        const board = createBoard();
        tap(board, 1.5, 0.1);
        tap(board, 0.92, 2.4);
        tap(board, 2.5, 2.5);
        expect(board.events).toEqual([`tap ${grid.sideAlong(1, 2)}`, `tap ${grid.sideAlong(posts * 2 + 1, posts * 3 + 1)}`]);
    });
});

function createBoard() {
    const events: string[] = [];
    const gestures = createBoardGesturesViewModel({
        grid,
        onDraggedAlong: (side) => events.push(`along ${side}`),
        onDragFinished: () => events.push('finish'),
        onSideTapped: (side) => events.push(`tap ${side}`),
    });
    return { gestures, events };
}

function drag(board: ReturnType<typeof createBoard>, points: readonly (readonly [number, number])[]): void {
    board.gestures.press(points[0][0], points[0][1]);
    for (let i = 1; i < points.length; i++) board.gestures.move(points[i][0], points[i][1]);
    board.gestures.release();
}

function tap(board: ReturnType<typeof createBoard>, x: number, y: number): void {
    board.gestures.press(x, y);
    board.gestures.release();
}
