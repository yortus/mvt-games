import { describe, expect, it } from 'vitest';
import { createHeadlessAudio90, type HeadlessAudio90 } from 'audio90/headless';
import { refreshView, updateView } from '@mvtjs/pixi';
import type { RoomId } from '../data';
import { ROOM_SONGS } from '../sounds';
import { FADE_IN_MS, FADE_OUT_MS, RoomAudioView, SETTLE_MS } from './room-audio-view';

/** Long enough for a new room's song to have taken over. */
const TAKEOVER_MS = SETTLE_MS + FADE_OUT_MS + FADE_IN_MS;

describe('RoomAudioView', () => {
    it('fades from one room\'s song to the next, and plays on where two rooms share one', () => {
        const { music, isPlaying, visit } = setUp();
        expect(isPlaying('atrium')).toBe(true);
        visit('entrance', TAKEOVER_MS);
        expect(music.positionMs).toBeCloseTo(TAKEOVER_MS, -2);
        visit('chaos-gallery', TAKEOVER_MS);
        expect(isPlaying('chaos-gallery')).toBe(true);
    });

    it('plays on while the visitor goes in and out of a doorway', () => {
        const { music, isPlaying, visit } = setUp();
        for (let i = 0; i < 6; i++) {
            visit('chaos-corridor', SETTLE_MS / 2);
            visit('atrium', SETTLE_MS / 2);
        }
        expect(isPlaying('atrium')).toBe(true);
        expect(music.positionMs).toBeCloseTo(6 * SETTLE_MS, -2);
    });

    it('ends up on the song of the last room, when the visitor hurries through another as the songs change', () => {
        const { isPlaying, visit } = setUp();
        visit('film-corridor', SETTLE_MS + FADE_OUT_MS / 2);
        visit('night-corridor', TAKEOVER_MS);
        expect(isPlaying('night-corridor')).toBe(true);
        visit('night-room', TAKEOVER_MS);
        expect(isPlaying('night-room')).toBe(true);
    });
});

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** One frame, in ms. */
const TICK_MS = 1000 / 60;

interface SetUp {
    readonly music: HeadlessAudio90;
    /** Whether the song of `room` is the one that plays. */
    readonly isPlaying: (room: RoomId) => boolean;
    /** Puts the visitor in `room` for `ms`. */
    readonly visit: (room: RoomId, ms: number) => void;
}

function setUp(): SetUp {
    let room: RoomId = 'atrium';
    const music = createHeadlessAudio90();
    const view = RoomAudioView({ music, room: () => room });
    return {
        music,
        isPlaying: (each) => music.song === ROOM_SONGS[each],
        visit(next, ms) {
            room = next;
            for (let i = 0; i < ms / TICK_MS; i++) {
                music.update(TICK_MS);
                updateView(view, TICK_MS);
                refreshView(view);
            }
        },
    };
}
