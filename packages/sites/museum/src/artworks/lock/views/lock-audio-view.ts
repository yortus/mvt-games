import { Container } from 'pixi.js';
import { setRefresh } from '@mvtjs/pixi';
import { createReaction, increased } from '@mvtjs/utils';
import type { PlaySound } from '../../artwork';
import { BARREL_KNOCK, BOLT_CLUNK, PIN_CLICK } from '../lock-sounds';
import type { LockModel } from '../models';

// ---------------------------------------------------------------------------
// Bindings
// ---------------------------------------------------------------------------

export interface LockAudioViewBindings {
    readonly playSound: PlaySound;
    /** How many pins have dropped, and how often the barrel has stopped short and opened. */
    readonly lock: Pick<LockModel, 'dropCount' | 'stopCount' | 'openCount'>;
}

// ---------------------------------------------------------------------------
// View
// ---------------------------------------------------------------------------

/** Plays the pins as they click over the key, and the barrel as it stops short or opens. */
export function LockAudioView({ playSound, lock }: LockAudioViewBindings): Container {
    const view = new Container();
    view.label = 'lock-audio';
    const playPinSoundOnEachDrop = createReaction({
        watch: () => lock.dropCount,
        when: increased,
        react: () => {
            playSound(PIN_CLICK);
        },
    });
    const playKnockSoundWhenBarrelStops = createReaction({
        watch: () => lock.stopCount,
        when: increased,
        react: () => {
            playSound(BARREL_KNOCK);
        },
    });
    const playBoltSoundWhenLockOpens = createReaction({
        watch: () => lock.openCount,
        when: increased,
        react: () => {
            playSound(BOLT_CLUNK);
        },
    });
    setRefresh(view, () => {
        playPinSoundOnEachDrop();
        playKnockSoundWhenBarrelStops();
        playBoltSoundWhenLockOpens();
    });
    return view;
}
