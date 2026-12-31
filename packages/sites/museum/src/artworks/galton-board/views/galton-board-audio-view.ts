import { Container } from 'pixi.js';
import { setRefresh } from '@mvtjs/pixi';
import { createReaction, increased } from '@mvtjs/utils';
import type { PlaySound } from '../../artwork';
import { BALL_TAP } from '../ball-sound';
import { BIN_COUNT } from '../models';

// ---------------------------------------------------------------------------
// Bindings
// ---------------------------------------------------------------------------

export interface GaltonBoardAudioViewBindings {
    readonly playSound: PlaySound;
    /** How many balls have landed in a bin, and which bin the last was. */
    readonly landingCount: () => number;
    readonly lastBin: () => number;
}

// ---------------------------------------------------------------------------
// View
// ---------------------------------------------------------------------------

/** Plays a tap as a ball lands, from its own side of the board, and higher the further it is from the middle. */
export function GaltonBoardAudioView({ playSound, landingCount, lastBin }: GaltonBoardAudioViewBindings): Container {
    const view = new Container();
    view.label = 'galton-board-audio';
    const playTapSoundOnEachLanding = createReaction({
        watch: landingCount,
        when: increased,
        react: () => {
            const aside = (2 * lastBin()) / (BIN_COUNT - 1) - 1;
            playSound(BALL_TAP, { note: LOWEST_NOTE + Math.round(HIGHER * Math.abs(aside)), pan: WIDEST_PAN * aside });
        },
    });
    setRefresh(view, playTapSoundOnEachLanding);
    return view;
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** The middle bin's note, as a MIDI note number, and how many semitones higher the outermost are. */
const LOWEST_NOTE = 76;
const HIGHER = 12;
/** How far to one side an outermost bin sounds, from 0 to 1. */
const WIDEST_PAN = 0.6;
