// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ElementEntryStarter } from '../entry-types';
import { createGamePageModel, type GamePageModel, GamePageView } from './plain';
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
    Reflect.deleteProperty(navigator, 'getGamepads');
    document.body.replaceChildren();
});

describe('startGamePage', () => {
    it('keeps a pause that was set while the game loaded', async () => {
        const game = createFakeGame();
        page = startGamePage({ starter: game.starter });
        page.isPaused = true;
        await page.ready;
        playFrames(5);

        expect(game.playedMs).toBe(0);

        page.isPaused = false;
        playFrames(5);
        expect(game.playedMs).toBeGreaterThan(0);
    });

    it('plays the game from a gamepad, though not while the game is paused', async () => {
        vi.spyOn(document, 'hasFocus').mockReturnValue(true);
        let isADown = false;
        Object.defineProperty(navigator, 'getGamepads', {
            configurable: true,
            value: () => [{ mapping: 'standard', axes: [0, 0], buttons: [{ pressed: isADown }] }],
        });
        const reports: boolean[] = [];
        const starter: ElementEntryStarter = {
            kind: 'element',
            arcadeControls: 'keys-only',
            start: ({ controls }) => {
                const stop = controls.listen({ onPrimaryButtonChanged: (pressed) => reports.push(pressed) });
                return { views: [], update: () => {}, render: () => {}, destroy: stop };
            },
        };
        page = startGamePage({ starter });
        await page.ready;

        page.isPaused = true;
        isADown = true;
        playFrames(2);
        page.isPaused = false;
        playFrames(2);
        expect(reports).toEqual([]);

        isADown = false;
        playFrames(1);
        isADown = true;
        playFrames(1);
        expect(reports).toEqual([true]);
    });

    it('measures its frames only while it is measured', async () => {
        page = startGamePage({ starter: createFakeGame().starter });
        await page.ready;
        expect(page.metrics).toBeUndefined();

        page.isMeasured = true;
        playFrames(2);
        expect(page.metrics).toBeDefined();

        page.isMeasured = false;
        expect(page.metrics).toBeUndefined();
    });
});

describe('a page with the kit\'s plain settings and view', () => {
    it('pauses on Escape, and leaves an Escape that the game took to the game', async () => {
        const game = createFakeGame();
        ({ page } = await startPlainPage(game.starter));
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

    it('sets the sound as the player left it on their last visit', async () => {
        const first = await startPlainPage(createFakeGame().starter);
        page = first.page;
        playFrames(1);
        expect(isMutedNoteShown()).toBe(false);

        first.model.sfxVolume = 0.2;
        pressKey('m');
        page.destroy();
        ({ page } = await startPlainPage(createFakeGame().starter));
        playFrames(1);

        expect(isMutedNoteShown()).toBe(true);
        expect(page.sound.settings.sfxVolume).toBe(0.2);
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

/** Starts a page for `starter` with the kit's plain settings and view, as a game with no look of its own builds it. */
async function startPlainPage(starter: ElementEntryStarter): Promise<{ readonly page: GamePage; readonly model: GamePageModel }> {
    const started = startGamePage({ starter });
    const model = createGamePageModel({ page: started, id: ID });
    started.element.append(GamePageView({ model }));
    await started.ready;
    return { page: started, model };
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
