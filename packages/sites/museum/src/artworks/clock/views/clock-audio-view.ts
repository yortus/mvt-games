import { Container } from 'pixi.js';
import { setRefresh } from '@mvtjs/pixi';
import { createReaction, increased } from '@mvtjs/utils';
import type { PlaySound } from '../../artwork';
import { TICK, TICK_NOTES } from '../tick-sound';

// ---------------------------------------------------------------------------
// Bindings
// ---------------------------------------------------------------------------

export interface ClockAudioViewBindings {
    readonly playSound: PlaySound;
    /** How many times a tooth has landed on the anchor. */
    readonly beatCount: () => number;
}

// ---------------------------------------------------------------------------
// View
// ---------------------------------------------------------------------------

/** Plays a tick for one arm of the anchor, and a lower one for the other. */
export function ClockAudioView({ playSound, beatCount }: ClockAudioViewBindings): Container {
    const view = new Container();
    view.label = 'clock-audio';
    const playTickSoundOnEachBeat = createReaction({
        watch: beatCount,
        when: increased,
        react: (count) => {
            playSound(TICK, { note: TICK_NOTES[count % 2] });
        },
    });
    setRefresh(view, playTickSoundOnEachBeat);
    return view;
}
