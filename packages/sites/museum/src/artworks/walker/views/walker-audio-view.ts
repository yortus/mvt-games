import { Container } from 'pixi.js';
import { setRefresh } from '@mvtjs/pixi';
import { createReaction, increased } from '@mvtjs/utils';
import type { PlaySound } from '../../artwork';
import { SAND_STEP } from '../step-sound';

// ---------------------------------------------------------------------------
// Bindings
// ---------------------------------------------------------------------------

export interface WalkerAudioViewBindings {
    readonly playSound: PlaySound;
    /** How many times a foot has come down. */
    readonly footprintCount: () => number;
}

// ---------------------------------------------------------------------------
// View
// ---------------------------------------------------------------------------

/** Plays each foot as it comes down on the sand. */
export function WalkerAudioView({ playSound, footprintCount }: WalkerAudioViewBindings): Container {
    const view = new Container();
    view.label = 'walker-audio';
    const playStepSoundOnEachFootprint = createReaction({
        watch: footprintCount,
        when: increased,
        react: (count) => {
            // Now a little to the left, and now to the right
            playSound(SAND_STEP, { pan: count % 2 === 0 ? -0.25 : 0.25 });
        },
    });
    setRefresh(view, playStepSoundOnEachFootprint);
    return view;
}
