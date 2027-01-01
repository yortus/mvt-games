import { Container } from 'pixi.js';
import { setRefresh } from '@mvtjs/pixi';
import { createReaction, increased } from '@mvtjs/utils';
import type { PlaySound } from '../../artwork';
import { BOARD_WIDTH, type FallingBallsModel, RECENT_HIT_COUNT } from '../models';
import { STRUCK_BAR } from '../struck-bar-sound';

// ---------------------------------------------------------------------------
// Bindings
// ---------------------------------------------------------------------------

export interface FallingBallsAudioViewBindings {
    readonly playSound: PlaySound;
    /** How many times a ball has struck a bar, and each of the last few hits. */
    readonly hits: Pick<FallingBallsModel, 'hitCount' | 'hitAt'>;
}

// ---------------------------------------------------------------------------
// View
// ---------------------------------------------------------------------------

/** Plays each bar as a ball strikes it, from its own side of the board, and louder for a harder hit. */
export function FallingBallsAudioView({ playSound, hits }: FallingBallsAudioViewBindings): Container {
    const view = new Container();
    view.label = 'falling-balls-audio';
    const playBarSoundsOnNewHits = createReaction({
        watch: () => hits.hitCount,
        when: increased,
        react: (count, previous) => {
            // Two balls can land in one tick
            for (let i = Math.max(previous, count - RECENT_HIT_COUNT) + 1; i <= count; i++) {
                const { bar, x, strength } = hits.hitAt(i);
                playSound(STRUCK_BAR, { note: bar.note, volume: strength, pan: WIDEST_PAN * (2 * x / BOARD_WIDTH - 1) });
            }
        },
    });
    setRefresh(view, playBarSoundsOnNewHits);
    return view;
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** How far to one side a hit at the edge of the board sounds, from 0 to 1. */
const WIDEST_PAN = 0.6;
