import { Container } from 'pixi.js';
import { setRefresh } from '@mvtjs/pixi';
import { createReaction, increased } from '@mvtjs/utils';
import type { PlaySound } from '../../artwork';
import { KNOCK } from '../knock';
import type { RoomWavesModel } from '../models';

// ---------------------------------------------------------------------------
// Bindings
// ---------------------------------------------------------------------------

export interface RoomWavesAudioViewBindings {
    readonly playSound: PlaySound;
    /** A fixed value. The view reads how many waves have reached the ear, and how strong the last one was. */
    readonly arrivals: Pick<RoomWavesModel, 'arrivalCount' | 'arrivalStrength'>;
}

// ---------------------------------------------------------------------------
// View
// ---------------------------------------------------------------------------

/** Plays the knock each time that a wave from it reaches the ear, and more loudly the stronger the wave is there. */
export function RoomWavesAudioView({ playSound, arrivals }: RoomWavesAudioViewBindings): Container {
    const view = new Container();
    view.label = 'room-waves-audio';
    const playKnockSoundOnEachArrival = createReaction({
        watch: () => arrivals.arrivalCount,
        when: increased,
        react: () => {
            playSound(KNOCK, { volume: Math.min(1, arrivals.arrivalStrength) ** EVENNESS });
        },
    });
    setRefresh(view, playKnockSoundOnEachArrival);
    return view;
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** Below 1, it brings the faint waves up a little, so that they can still be heard. */
const EVENNESS = 0.7;
