import type { Audio90Song } from 'audio90';
import type { RoomId } from '../data';
import { CHAOS_SONG } from './chaos-song';
import { FILM_SONG } from './film-song';
import { GARDEN_SONG } from './garden-song';
import { HALL_SONG } from './hall-song';
import { LOGIC_SONG } from './logic-song';
import { MACHINES_SONG } from './machines-song';
import { MATHEMATICS_SONG } from './mathematics-song';
import { NATURE_SONG } from './nature-song';
import { NIGHT_SONG } from './night-song';
import { PAINTING_SONG } from './painting-song';
import { PIXELS_SONG } from './pixels-song';
import { ILLUSIONS_SONG } from './illusions-song';
import { SOUND_GALLERY_SONG } from './sound-gallery-song';

// Each room's own quiet sound, for the Audio90. They're songs, but slow ones,
// about a minute long, that go round for as long as the visitor stays. What
// never stops, such as the wind, starts in a pattern of its own, `start`. The
// song goes back to the pattern after it, so the wind never starts again.
//
// Every song is written to about -24 LUFS, the unit for how loud something
// sounds, so no room is louder than the last. The Sound gallery's is far
// quieter, and the Machines gallery's a little, since their pictures have
// sounds of their own. A game's music is
// written to -20, but these are there to be looked past. `npm run audio:render` with a
// song's file measures it.

// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------

/** The song that each room plays. Rooms that open onto each other can share one, which then plays on as the visitor walks between them. */
export const ROOM_SONGS: Readonly<Record<RoomId, Audio90Song>> = {
    'entrance': HALL_SONG,
    'atrium': HALL_SONG,
    'chaos-corridor': GARDEN_SONG,
    'chaos-gallery': CHAOS_SONG,
    'mathematics-corridor': GARDEN_SONG,
    'mathematics-gallery': MATHEMATICS_SONG,
    'nature-corridor': GARDEN_SONG,
    'nature-gallery': NATURE_SONG,
    'logic-corridor': GARDEN_SONG,
    'logic-gallery': LOGIC_SONG,
    'night-corridor': NIGHT_SONG,
    'night-room': NIGHT_SONG,
    'painting-corridor': GARDEN_SONG,
    'painting-gallery': PAINTING_SONG,
    'film-corridor': FILM_SONG,
    'film-gallery': FILM_SONG,
    'illusions-corridor': ILLUSIONS_SONG,
    'illusions-gallery': ILLUSIONS_SONG,
    'lower-hall': HALL_SONG,
    'lower-stairs': HALL_SONG,
    'pixels-corridor': PIXELS_SONG,
    'pixels-gallery': PIXELS_SONG,
    'sound-corridor': SOUND_GALLERY_SONG,
    'sound-gallery': SOUND_GALLERY_SONG,
    'machines-corridor': MACHINES_SONG,
    'machines-gallery': MACHINES_SONG,
};
