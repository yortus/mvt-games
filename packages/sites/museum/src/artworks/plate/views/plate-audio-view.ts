import { Container } from 'pixi.js';
import { setRefresh } from '@mvtjs/pixi';
import { createReaction, increased } from '@mvtjs/utils';
import type { PlaySound } from '../../artwork';
import { BOWED_PLATE } from '../plate-sound';

// ---------------------------------------------------------------------------
// Bindings
// ---------------------------------------------------------------------------

export interface PlateAudioViewBindings {
    readonly playSound: PlaySound;
    /** How many strokes of the bow there have been. */
    readonly strokeCount: () => number;
    /** The note that the plate sounds, as a MIDI note number. */
    readonly note: () => number;
}

// ---------------------------------------------------------------------------
// View
// ---------------------------------------------------------------------------

/** Plays each stroke of the bow. */
export function PlateAudioView({ playSound, strokeCount, note }: PlateAudioViewBindings): Container {
    const view = new Container();
    view.label = 'plate-audio';
    const playBowSoundOnEachStroke = createReaction({
        watch: strokeCount,
        when: increased,
        react: () => {
            playSound(BOWED_PLATE, { note: note() });
        },
    });
    setRefresh(view, playBowSoundOnEachStroke);
    return view;
}
