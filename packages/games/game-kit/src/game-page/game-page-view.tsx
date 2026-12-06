/** @jsxImportSource @mvtjs/html */
import type { GamePageModel } from './game-page-model';
import './game-page.css';

// ---------------------------------------------------------------------------
// Bindings
// ---------------------------------------------------------------------------

export interface GamePageViewBindings {
    /** The page's state. Read once. */
    readonly model: GamePageModel;
}

// ---------------------------------------------------------------------------
// View
// ---------------------------------------------------------------------------

/**
 * What a standalone game's page draws over the game: an overlay while the
 * game is paused, and a note in a corner while the sound is off. It handles
 * the page's own keys. Escape pauses the game, or plays it on, and M turns
 * the sound off or on. A click on the overlay plays the game on too. A key
 * the game has already taken, such as Escape to go back in a menu of its own
 * (marked with `preventDefault`), is left to the game.
 */
export function GamePageView({ model }: GamePageViewBindings): Element {
    window.addEventListener('keydown', onKeyDown);

    return (
        <div class="game-page-layer" onDestroyed={() => window.removeEventListener('keydown', onKeyDown)}>
            <p class="game-page-muted" visible={() => model.isMuted} text="Sound off (M)" />
            <div class="game-page-paused" visible={() => model.isPaused} onClick={model.resume}>
                <p class="game-page-heading" text="Paused" />
                <p text="Press Escape, or click, to play on." />
                <p text="M turns the sound off or on." />
            </div>
        </div>
    );

    function onKeyDown(e: KeyboardEvent): void {
        if (e.defaultPrevented || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
        if (e.key === 'Escape') {
            e.preventDefault();
            model.togglePause();
        }
        else if (e.key === 'm' || e.key === 'M') {
            model.toggleMute();
        }
    }
}
