import { Container } from 'pixi.js';
import type { MusicChip } from '@mvtjs/game-kit/sound';
import { setRefresh, setUpdate } from '@mvtjs/pixi';
import type { RoomId } from '../data';
import { ROOM_SONGS } from '../sounds';

// ---------------------------------------------------------------------------
// Bindings
// ---------------------------------------------------------------------------

export interface RoomAudioViewBindings {
    /** The chip that the rooms' songs play on. The view stops everything on it to change the song, so it plays nothing else. */
    readonly music: MusicChip<'audio90'>;
    /** The room the visitor is in. */
    readonly room: () => RoomId;
}

/** How long the visitor must be among a new room's sounds before its song takes over, so lingering in a doorway doesn't start one after another. */
export const SETTLE_MS = 500;
/** How long the last room's song takes to fade out, and then the next one to fade in. */
export const FADE_OUT_MS = 1200;
export const FADE_IN_MS = 2500;

// ---------------------------------------------------------------------------
// View
// ---------------------------------------------------------------------------

/**
 * Plays the quiet song of the room that the visitor is in. As they walk into
 * a room with another song, the last one fades out, and then the next one
 * fades in. A song that two rooms share plays on between them.
 */
export function RoomAudioView({ music, room }: RoomAudioViewBindings): Container {
    const view = new Container();
    view.label = 'room-audio';
    let song = ROOM_SONGS[room()];
    // Presentation state: how long the visitor has been somewhere with another song
    let elsewhereMs = 0;
    music.play(song, { fadeMs: FADE_IN_MS });
    setUpdate(view, update);
    setRefresh(view, refresh);
    return view;

    function update(deltaMs: number): void {
        elsewhereMs = ROOM_SONGS[room()] === song ? 0 : elsewhereMs + deltaMs;
    }

    function refresh(): void {
        const next = ROOM_SONGS[room()];
        if (next === song || elsewhereMs < SETTLE_MS) return;
        song = next;
        elsewhereMs = 0;
        music.stop(undefined, { fadeMs: FADE_OUT_MS });
        music.queue(song, { fadeMs: FADE_IN_MS });
    }
}
