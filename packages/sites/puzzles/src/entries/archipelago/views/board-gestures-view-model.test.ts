import { describe, expect, it } from 'vitest';
import { createSeaChart, type SeaChart } from '../models';
import { createBoardGesturesViewModel } from './board-gestures-view-model';

// Positions are in squares from the sea's top left corner: (0.5, 0.5) is the middle of its top left place.
//
//     2 . 3 . .
//     . . . . .
//     . . 2 . 1
//
// The links are the 2 and the 3 across the top, the 2 and the 1 across the bottom, then the 3 and the 2 down.

const chart = readChart(['2.3..', '.....', '..2.1']);
const [top, bottom, down] = [0, 1, 2];

describe('BoardGesturesViewModel', () => {
    it('goes along a link once a drag from an island is past its middle, then on from the island at its end', () => {
        const board = createBoard();
        expect(board.gestures.press(0.6, 0.4)).toBe(true);
        board.gestures.move(1.4, 0.5);
        expect(board.events).toEqual([]);
        board.gestures.move(1.6, 0.7);
        expect(board.gestures.island).toBe(1);
        // A turn at the 3, down to the 2, in one quick move past its middle
        board.gestures.move(2.6, 1.6);
        board.gestures.release();
        expect(board.events).toEqual([`along ${top}`, `along ${down}`, 'finish']);
    });

    it('starts no drag from the water, and won\'t go straight back along the link it came by', () => {
        const board = createBoard();
        expect(board.gestures.press(1.5, 1.5)).toBe(false);
        board.gestures.move(4.5, 2.5);
        expect(board.gestures.press(4.5, 2.5)).toBe(true);
        board.gestures.move(3.2, 2.5);
        board.gestures.move(4.4, 2.5);
        board.gestures.release();
        expect(board.events).toEqual([`along ${bottom}`, 'finish']);
    });

    it('taps the link nearest a tap on the water, and nothing for a tap far from any', () => {
        const board = createBoard();
        board.gestures.tap(1.5, 0.7);
        board.gestures.tap(2.6, 1.5);
        board.gestures.tap(0.5, 2.5);
        expect(board.events).toEqual([`tap ${top}`, `tap ${down}`]);
    });
});

function readChart(rows: readonly string[]): SeaChart {
    const places = Int8Array.from(rows.join(''), (char) => (char === '.' ? -1 : Number(char)));
    return createSeaChart({ rows: rows.length, cols: rows[0].length, places });
}

function createBoard() {
    const events: string[] = [];
    const gestures = createBoardGesturesViewModel({
        chart,
        onDraggedAlong: (link) => events.push(`along ${link}`),
        onDragFinished: () => events.push('finish'),
        onLinkTapped: (link) => events.push(`tap ${link}`),
    });
    return { gestures, events };
}
