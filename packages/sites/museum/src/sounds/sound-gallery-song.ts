import { createAudio90Song } from 'audio90';
import { ROOM_AIR } from './instruments';

// ---------------------------------------------------------------------------
// Song
// ---------------------------------------------------------------------------

/**
 * The Sound gallery, which leaves the notes to its pictures. There's only the
 * air in the room, and it's far quieter than the other rooms' songs, so that
 * the faintest of them can be heard over it.
 */
export const SOUND_GALLERY_SONG = createAudio90Song({
    bpm: 60,
    rowsPerBeat: 1,
    volume: 0.3,
    instruments: { A: ROOM_AIR },
    reverb: { size: 0.9, decayMs: 3500, damping: 0.5, level: 0.4 },
    patterns: {
        start: '| C-4 A |',
        air: Array.from({ length: 16 }, () => '| |').join('\n'),
    },
    order: ['start', 'air'],
    loop: 1,
});
