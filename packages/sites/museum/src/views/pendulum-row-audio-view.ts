import { Container } from 'pixi.js';
import type { SfxChip } from '@mvtjs/game-kit/sound';
import { setRefresh } from '@mvtjs/pixi';
import { createReaction, increased } from '@mvtjs/utils';
import { PENDULUM_GAP, PENDULUM_ROW_ROOMS, PENDULUM_ROW_SPOT, type RoomId } from '../data';
import type { PendulumRowModel } from '../models';
import { BRUSHED_BAR, PENDULUM_NOTES } from '../sounds';

// ---------------------------------------------------------------------------
// Bindings
// ---------------------------------------------------------------------------

export interface PendulumRowAudioViewBindings {
    readonly sfx: SfxChip<'audio90'>;
    /** How many times each pendulum has sounded its note, from the longest. */
    readonly noteCounts: PendulumRowModel['noteCounts'];
    /** Where the visitor is, and the way they face. */
    readonly room: () => RoomId;
    readonly visitorX: () => number;
    readonly visitorZ: () => number;
    readonly heading: () => number;
}

// ---------------------------------------------------------------------------
// View
// ---------------------------------------------------------------------------

/** Plays each pendulum's note as it brushes its bar: from where it hangs, and quieter from further away. */
export function PendulumRowAudioView({ sfx, noteCounts, room, visitorX, visitorZ, heading }: PendulumRowAudioViewBindings): Container {
    const view = new Container();
    view.label = 'pendulum-row-audio';
    const playPendulumSoundOnEachSwing = createReaction({
        watch: noteCounts.map((_, i) => () => noteCounts[i]),
        when: increased,
        react: (_count, _previous, i) => {
            if (!PENDULUM_ROW_ROOMS.includes(room())) return;
            const dx = PENDULUM_ROW_SPOT.x + (i - (noteCounts.length - 1) / 2) * PENDULUM_GAP - visitorX();
            const dz = PENDULUM_ROW_SPOT.z - visitorZ();
            const distance = Math.hypot(dx, dz);
            const volume = 1 - (distance - FULL_DISTANCE) / (SILENT_DISTANCE - FULL_DISTANCE);
            if (volume <= 0) return;
            // How far to the visitor's right it is
            const aside = (Math.cos(heading()) * dz - Math.sin(heading()) * dx) / Math.max(distance, 1);
            sfx.play(BRUSHED_BAR, { note: PENDULUM_NOTES[i], volume: Math.min(1, volume) ** 2, pan: WIDEST_PAN * aside });
        },
    });
    setRefresh(view, playPendulumSoundOnEachSwing);
    return view;
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** How near the visitor must be to hear a pendulum in full, and how far away it can't be heard, in metres. */
const FULL_DISTANCE = 2;
const SILENT_DISTANCE = 10;
const WIDEST_PAN = 0.7;
