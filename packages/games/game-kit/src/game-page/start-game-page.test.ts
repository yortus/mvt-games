// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ElementEntryStarter } from '../entry-types';
import { type GamePage, startGamePage } from './start-game-page';

let page: GamePage | undefined;

beforeEach(() => {
    localStorage.clear();
    vi.useFakeTimers({ toFake: ['requestAnimationFrame', 'cancelAnimationFrame'] });
    // The page's sound warns that it can't start, since the test page has no AudioWorklet. The games here make no sound
    vi.spyOn(console, 'warn').mockImplementation(() => {});
});

afterEach(() => {
    page?.destroy();
    page = undefined;
    vi.useRealTimers();
    vi.restoreAllMocks();
    document.body.replaceChildren();
});

describe('startGamePage', () => {
    it('pauses on Escape, and leaves an Escape that the game took to the game', async () => {
        const game = createFakeGame();
        page = await startGamePage({ id: ID, starter: game.starter });
        playFrames(2);

        pressKey('Escape');
        playFrames(1);
        const playedMs = game.playedMs;
        playFrames(5);
        expect(game.playedMs).toBe(playedMs);

        // A game that takes Escape hears it first, and marks it as handled
        const takeEscape = (e: KeyboardEvent): void => e.preventDefault();
        window.addEventListener('keydown', takeEscape, { capture: true });
        pressKey('Escape');
        window.removeEventListener('keydown', takeEscape, { capture: true });
        playFrames(5);
        expect(game.playedMs).toBe(playedMs);
    });

    it('remembers that the player turned the sound off', async () => {
        page = await startGamePage({ id: ID, starter: createFakeGame().starter });
        expect(isMutedNoteShown()).toBe(false);

        pressKey('m');
        playFrames(1);
        page.destroy();
        page = await startGamePage({ id: ID, starter: createFakeGame().starter });
        playFrames(1);

        expect(isMutedNoteShown()).toBe(true);
    });
});

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const ID = 'test-game';

/** Creates an element entry that counts its play time. */
function createFakeGame(): { readonly playedMs: number; readonly starter: ElementEntryStarter } {
    let playedMs = 0;
    const starter: ElementEntryStarter = {
        kind: 'element',
        start: () => ({
            views: [],
            update: (deltaMs) => {
                playedMs += deltaMs;
            },
            render: () => {},
            destroy: () => {},
        }),
    };
    return {
        get playedMs() {
            return playedMs;
        },
        starter,
    };
}

function playFrames(count: number): void {
    for (let i = 0; i < count; i++) vi.advanceTimersToNextFrame();
}

function pressKey(key: string): void {
    window.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
}

function isMutedNoteShown(): boolean {
    return document.querySelector('.game-page-muted')?.hasAttribute('hidden') === false;
}
