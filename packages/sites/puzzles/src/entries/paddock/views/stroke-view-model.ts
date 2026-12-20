import type { SideMark } from '../models';
import type { DrawnMark } from './board-gestures-view-model';

// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

/**
 * What a drag over the paddock does to the sides it goes over: a stroke. The
 * first side says whether it draws or rubs out. If that side is already
 * marked with what the drag draws, the stroke rubs out that kind of mark
 * from every side it goes over. Otherwise it draws on every side it goes
 * over. So going back over a line just drawn leaves it, and a drag can't
 * flicker between drawing and rubbing out.
 *
 * Each stroke is undone as one. It begins with its first mark, so a drag
 * that changes nothing leaves nothing to undo.
 */
export interface StrokeViewModel {
    /** The drag went over `side`, drawing `mark`. */
    markOver: (side: number, mark: DrawnMark) => void;
    /** The drag ended, so the next begins a stroke of its own. */
    finish: () => void;
}

// ---------------------------------------------------------------------------
// Options
// ---------------------------------------------------------------------------

export interface StrokeViewModelOptions {
    readonly markAt: (side: number) => SideMark;
    /** The player began a stroke, with its first mark to come. */
    readonly onStrokeStarted: () => void;
    readonly onSideMarked: (side: number, mark: SideMark) => void;
    readonly onStrokeFinished: () => void;
}

// ---------------------------------------------------------------------------
// Factory
// ---------------------------------------------------------------------------

/** Creates the strokes, with none being made. */
export function createStrokeViewModel(options: StrokeViewModelOptions): StrokeViewModel {
    const { markAt, onStrokeStarted, onSideMarked, onStrokeFinished } = options;
    // Whether the drag draws or rubs out, once its first side says, and whether its stroke has begun
    let effect: StrokeEffect = 'undecided';
    let isStroking = false;

    return {
        markOver(side, mark) {
            const isDrawn = markAt(side) === mark;
            if (effect === 'undecided') effect = isDrawn ? 'rub-out' : 'draw';
            if (effect === 'draw' && !isDrawn) markSide(side, mark);
            else if (effect === 'rub-out' && isDrawn) markSide(side, 'unknown');
        },
        finish() {
            effect = 'undecided';
            if (isStroking) onStrokeFinished();
            isStroking = false;
        },
    };

    function markSide(side: number, mark: SideMark): void {
        if (!isStroking) {
            isStroking = true;
            onStrokeStarted();
        }
        onSideMarked(side, mark);
    }
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** Whether a drag draws or rubs out: undecided until it goes over its first side. */
type StrokeEffect = 'undecided' | 'draw' | 'rub-out';
