import { Container } from 'pixi.js';
import { setRefresh } from '@mvtjs/pixi';
import { watch } from '@mvtjs/utils';
import type { SfxChip } from '@mvtjs/game-kit/sound';
import { CLASHED, CROSSED, PLANTED, RUBBED, SOLVED, UNDONE } from '../data';

// ---------------------------------------------------------------------------
// Bindings
// ---------------------------------------------------------------------------

/** What an `AudioView` plays on, and what it plays the sounds of. Each count rises at a moment worth a sound. */
export interface AudioViewBindings {
    /** The chip the sound effects play on. It is the view's output, so the view reads it once. */
    readonly sfx: SfxChip<'audio90'>;
    /** Hedges and crosses marked, marks rubbed out, marks that broke a rule, and strokes undone, in the open puzzle. */
    readonly hedgesMarked: () => number;
    readonly crossesMarked: () => number;
    readonly marksCleared: () => number;
    readonly clashesMade: () => number;
    readonly undosDone: () => number;
    /** Hedges marked in the stroke being made, which set its next pluck's note. */
    readonly strokeHedges: () => number;
    /** Where across the window the last mark was, from -1 at the left edge to 1 at the right, which its sound is panned to. */
    readonly markPan: () => number;
    /**
     * The number of puzzles opened on this visit. It rises each time the
     * puzzle shown changes, which happens when a puzzle is opened or started
     * again, and when a walkthrough starts or ends. The other counts are read
     * from the puzzle shown, so they can jump when it changes, even though the
     * player hasn't made a move. On the tick when this number changes, the
     * view stays silent for those counts.
     */
    readonly puzzlesOpened: () => number;
    /** Puzzles solved on this visit. */
    readonly puzzlesSolved: () => number;
}

// ---------------------------------------------------------------------------
// View
// ---------------------------------------------------------------------------

/**
 * Plays the game's sounds, on the Audio90. Each side of hedge planted
 * plucks softly, a step up a pentatonic scale from the last in its stroke,
 * so a long stroke climbs. A cross scratches, a mark rubbed out brushes, and
 * a mark that breaks a rule thuds low, twice, in place of its own sound.
 * Undo blips, and a songbird sings when the hedge is finished. A fast drag can make
 * several marks in a frame, and the frame plays one sound for them. When
 * the puzzle shown changes, its counts replace the last puzzle's, and on
 * that tick the view stays silent for them.
 */
export function AudioView(bindings: AudioViewBindings): Container {
    const { sfx } = bindings;
    const view = new Container();
    view.label = 'hedgerow-audio';
    const watcher = watch({
        hedges: bindings.hedgesMarked,
        crosses: bindings.crossesMarked,
        cleared: bindings.marksCleared,
        clashes: bindings.clashesMade,
        undos: bindings.undosDone,
        opened: bindings.puzzlesOpened,
        solved: bindings.puzzlesSolved,
    });
    setRefresh(view, refresh);
    return view;

    function refresh(): void {
        const w = watcher.poll();
        if (!w.opened.changed) {
            const pan = bindings.markPan() * PAN_SPREAD;
            if (w.clashes.increased) sfx.play(CLASHED, { pan });
            else if (w.hedges.increased) sfx.play(PLANTED, { note: PLUCK_ROOT + toPentatonic(bindings.strokeHedges() - 1), pan });
            else if (w.crosses.increased) sfx.play(CROSSED, { pan });
            else if (w.cleared.increased) sfx.play(RUBBED, { pan });
            if (w.undos.increased) sfx.play(UNDONE);
        }
        if (w.solved.increased) sfx.play(SOLVED);
    }
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** The note a stroke's first pluck plays at: G-4. */
const PLUCK_ROOT = 67;

/** A major pentatonic scale, in semitones up from the root, over two octaves. A longer stroke stays at the top. */
const PENTATONIC: readonly number[] = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24];

function toPentatonic(step: number): number {
    return PENTATONIC[Math.max(0, Math.min(step, PENTATONIC.length - 1))];
}

/** How wide the marks' sounds spread across the stereo field. */
const PAN_SPREAD = 0.5;
