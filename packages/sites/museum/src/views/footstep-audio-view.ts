import { Container } from 'pixi.js';
import type { SfxChip } from '@mvtjs/game-kit/sound';
import { setRefresh } from '@mvtjs/pixi';
import { createReaction, increased } from '@mvtjs/utils';
import type { FloorLook } from '../data';
import { FOOTSTEP_NOTES, FOOTSTEP_SOUNDS } from '../sounds';

// ---------------------------------------------------------------------------
// Bindings
// ---------------------------------------------------------------------------

export interface FootstepAudioViewBindings {
    readonly sfx: SfxChip<'audio90'>;
    /** How many footsteps have been taken. Each rise is one more. */
    readonly footstepCount: () => number;
    /** What the floor is made of where the last footstep landed. */
    readonly footstepFloor: () => FloorLook;
    /** Whether the visitor sprints, and so lands harder. */
    readonly isSprinting: () => boolean;
}

// ---------------------------------------------------------------------------
// View
// ---------------------------------------------------------------------------

/**
 * Plays the visitor's footsteps, one foot a little to the left and the other
 * a little to the right. Nobody's footsteps are all the same, so the note and
 * the volume change a little from one to the next.
 */
export function FootstepAudioView({ sfx, footstepCount, footstepFloor, isSprinting }: FootstepAudioViewBindings): Container {
    const view = new Container();
    view.label = 'footstep-audio';
    const playFootstepSoundOnEachFootstep = createReaction({
        watch: footstepCount,
        when: increased,
        react: playFootstepSound,
    });
    setRefresh(view, playFootstepSoundOnEachFootstep);
    return view;

    function playFootstepSound(count: number): void {
        const floor = footstepFloor();
        const { semitones, volume } = VARIATIONS[count % VARIATIONS.length];
        sfx.play(FOOTSTEP_SOUNDS[floor], {
            note: FOOTSTEP_NOTES[floor] + semitones,
            volume: volume * (isSprinting() ? SPRINTING_VOLUME : 1),
            pan: count % 2 === 0 ? -FOOT_PAN : FOOT_PAN,
        });
    }
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** How one footstep differs from another. There's an odd number of them, so each one falls on the left foot and then on the right. */
const VARIATIONS = [
    { semitones: 0, volume: 1 },
    { semitones: -1.2, volume: 0.85 },
    { semitones: 0.8, volume: 0.95 },
    { semitones: -0.5, volume: 0.8 },
    { semitones: 0.4, volume: 1 },
    { semitones: -0.9, volume: 0.9 },
    { semitones: 1.1, volume: 0.82 },
] as const;
const SPRINTING_VOLUME = 1.35;
/** How far each foot is from the middle, from 0 to 1. */
const FOOT_PAN = 0.14;
