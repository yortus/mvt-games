import type { SideMark } from '../models';

// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

/**
 * What a drag along the lines does to the sides it goes along: a stroke.
 * The first side says whether it fences or rubs out. If that side is
 * fenced already, the stroke rubs out the fence on every side it goes
 * along. Otherwise it fences every side it goes along, over a cross too. So
 * going back over a line just fenced leaves it, and a drag can't flicker
 * between fencing and rubbing out.
 *
 * Each stroke is undone as one. It begins with its first mark, so a drag
 * that changes nothing leaves nothing to undo.
 */
export interface StrokeViewModel {
    /** The drag went along `side`. */
    markAlong: (side: number) => void;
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
    // Whether the drag fences or rubs out, once its first side says, and whether its stroke has begun
    let effect: StrokeEffect = 'undecided';
    let isStroking = false;

    return {
        markAlong(side) {
            const isFenced = markAt(side) === 'fence';
            if (effect === 'undecided') effect = isFenced ? 'rub-out' : 'fence';
            if (effect === 'fence' && !isFenced) markSide(side, 'fence');
            else if (effect === 'rub-out' && isFenced) markSide(side, 'unknown');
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

/** Whether a drag fences or rubs out: undecided until it goes along its first side. */
type StrokeEffect = 'undecided' | 'fence' | 'rub-out';
