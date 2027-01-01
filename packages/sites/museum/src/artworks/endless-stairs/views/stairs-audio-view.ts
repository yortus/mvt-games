import { Container } from 'pixi.js';
import { setRefresh } from '@mvtjs/pixi';
import { createReaction, increased } from '@mvtjs/utils';
import type { PlaySound } from '../../artwork';
import type { StairsModel } from '../models';
import { STAIR_SOUNDS } from '../stair-sounds';

// ---------------------------------------------------------------------------
// Bindings
// ---------------------------------------------------------------------------

export interface StairsAudioViewBindings {
    readonly playSound: PlaySound;
    /** The stairs, for how many times the ball has landed, and on which one it landed last. */
    readonly stairs: Pick<StairsModel, 'landingCount' | 'step'>;
}

// ---------------------------------------------------------------------------
// View
// ---------------------------------------------------------------------------

/** Plays a stair's note, in all its octaves at once, as the ball lands on it. */
export function StairsAudioView({ playSound, stairs }: StairsAudioViewBindings): Container {
    const view = new Container();
    view.label = 'stairs-audio';
    const playStairSoundOnEachLanding = createReaction({
        watch: () => stairs.landingCount,
        when: increased,
        react: () => {
            const sounds = STAIR_SOUNDS[stairs.step];
            for (let i = 0; i < sounds.length; i++) playSound(sounds[i].sound, { note: sounds[i].note });
        },
    });
    setRefresh(view, playStairSoundOnEachLanding);
    return view;
}
