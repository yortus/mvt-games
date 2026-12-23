import { Container } from 'pixi.js';
import { setRefresh } from '@mvtjs/pixi';
import { watch } from '@mvtjs/utils';
import type { SfxChip } from '@mvtjs/game-kit/sound';
import { BUILT, CLASHED, CLEARED, DOUBLED, SOLVED, UNDONE } from '../data';

// ---------------------------------------------------------------------------
// Bindings
// ---------------------------------------------------------------------------

/** What an `AudioView` plays on, and what it plays the sounds of. Each count rises at a moment worth a sound. */
export interface AudioViewBindings {
    /** The chip the sound effects play on. It is the view's output, so the view reads it once. */
    readonly sfx: SfxChip<'audio90'>;
    /** Bridges built, links cleared, changes that broke a rule, and strokes undone, in the open puzzle. */
    readonly bridgesBuilt: () => number;
    readonly linksCleared: () => number;
    readonly clashesMade: () => number;
    readonly undosDone: () => number;
    /** Bridges built in the stroke being made, which set its next knock's note. */
    readonly strokeBridges: () => number;
    /** How many bridges the link changed last has, so a bridge made double knocks twice. */
    readonly lastBridges: () => number;
    /** Where across the window the last change was, from -1 at the left edge to 1 at the right, which its sound is panned to. */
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
 * Plays the game's sounds, on the Audio90. Each bridge built knocks softly,
 * a step up a pentatonic scale from the last in its stroke, so a long stroke
 * climbs, and a bridge made double knocks twice. A link cleared splashes, and
 * a change that breaks a rule thuds low, twice, in place of its own sound.
 * Undo blips, and wind chimes ring when every island is joined. A fast drag
 * can make several changes in a frame, and the frame plays one sound for
 * them. When the puzzle shown changes, its counts replace the last puzzle's,
 * and on that tick the view stays silent for them.
 */
export function AudioView(bindings: AudioViewBindings): Container {
    const { sfx } = bindings;
    const view = new Container();
    view.label = 'archipelago-audio';
    const watcher = watch({
        built: bindings.bridgesBuilt,
        cleared: bindings.linksCleared,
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
            const note = KNOCK_ROOT + toPentatonic(bindings.strokeBridges() - 1);
            if (w.clashes.increased) sfx.play(CLASHED, { pan });
            else if (w.built.increased) sfx.play(bindings.lastBridges() === 2 ? DOUBLED : BUILT, { note, pan });
            else if (w.cleared.increased) sfx.play(CLEARED, { pan });
            if (w.undos.increased) sfx.play(UNDONE);
        }
        if (w.solved.increased) sfx.play(SOLVED);
    }
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** The note a stroke's first knock plays at: C-5. */
const KNOCK_ROOT = 72;

/** A major pentatonic scale, in semitones up from the root, over two octaves. A longer stroke stays at the top. */
const PENTATONIC: readonly number[] = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24];

function toPentatonic(step: number): number {
    return PENTATONIC[Math.max(0, Math.min(step, PENTATONIC.length - 1))];
}

/** How wide the changes' sounds spread across the stereo field. */
const PAN_SPREAD = 0.5;
