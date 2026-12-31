import { Container } from 'pixi.js';
import { setRefresh } from '@mvtjs/pixi';
import { createReaction, increased } from '@mvtjs/utils';
import type { PlaySound } from '../../artwork';
import { LOOP_SOUNDS } from '../loop-sounds';
import type { LoopsModel } from '../models';

// ---------------------------------------------------------------------------
// Bindings
// ---------------------------------------------------------------------------

export interface LoopsAudioViewBindings {
    readonly playSound: PlaySound;
    readonly loops: Pick<LoopsModel, 'tune' | 'noteCounts' | 'lastNotes'>;
}

// ---------------------------------------------------------------------------
// View
// ---------------------------------------------------------------------------

/** Plays each note as its loop comes to it, one loop from the left and the other from the right. */
export function LoopsAudioView({ playSound, loops }: LoopsAudioViewBindings): Container {
    const view = new Container();
    view.label = 'loops-audio';
    const playNoteSoundAsItsLoopComesToIt = createReaction({
        watch: [() => loops.noteCounts[0], () => loops.noteCounts[1]],
        when: increased,
        react: (_count, _previous, loop) => {
            playSound(LOOP_SOUNDS[loop], { note: loops.tune[loops.lastNotes[loop]] });
        },
    });
    setRefresh(view, playNoteSoundAsItsLoopComesToIt);
    return view;
}
