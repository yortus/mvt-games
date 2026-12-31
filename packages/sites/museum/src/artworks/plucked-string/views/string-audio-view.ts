import { Container } from 'pixi.js';
import { setRefresh } from '@mvtjs/pixi';
import { createReaction, increased } from '@mvtjs/utils';
import type { PlaySound } from '../../artwork';
import type { StringModel } from '../models';
import { findPluckSounds } from '../pluck-sounds';

// ---------------------------------------------------------------------------
// Bindings
// ---------------------------------------------------------------------------

export interface StringAudioViewBindings {
    readonly playSound: PlaySound;
    /** The string, for the last time it was plucked. */
    readonly string: Pick<StringModel, 'pluckCount' | 'pluckPlace' | 'pluckAside' | 'note'>;
    /** How many equal parts the finger divides it into: 1 with no finger on it. */
    readonly partCount: () => number;
}

// ---------------------------------------------------------------------------
// View
// ---------------------------------------------------------------------------

/** Plays each pluck, with the harmonics that a string plucked there has, and louder for one that was pulled further. */
export function StringAudioView({ playSound, string, partCount }: StringAudioViewBindings): Container {
    const view = new Container();
    view.label = 'string-audio';
    const playStringSoundOnEachPluck = createReaction({
        watch: () => string.pluckCount,
        when: increased,
        react: () => {
            // With a finger on it, each part of the string moves as a string of its own would
            const sounds = findPluckSounds((string.pluckPlace * partCount()) % 1);
            const options = { note: string.note, volume: SOFTEST + (1 - SOFTEST) * Math.abs(string.pluckAside) };
            for (let i = 0; i < sounds.length; i++) playSound(sounds[i], options);
        },
    });
    setRefresh(view, playStringSoundOnEachPluck);
    return view;
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** How loud a string is that was hardly pulled at all. */
const SOFTEST = 0.25;
