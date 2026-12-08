/** @jsxImportSource @mvtjs/html */
import type { GamePageModel } from './game-page-model';
import './game-page-view.css';

// ---------------------------------------------------------------------------
// Bindings
// ---------------------------------------------------------------------------

export interface GamePageViewBindings {
    /** The page's settings, which the view shows and changes. Read once. */
    readonly model: GamePageModel;
}

// ---------------------------------------------------------------------------
// View
// ---------------------------------------------------------------------------

/**
 * The kit's plain view of a standalone game's settings, for a game that
 * doesn't draw its own. Append it to the page's element (`GamePage.element`),
 * and it's drawn over the game. While the game plays, it shows a pause
 * button in a corner, and a note while the sound is off. While the game is
 * paused, it shows the pause menu instead. The menu has a button to play
 * on, a slider each for the music and the sound effects, and a button that
 * turns the sound off or on. On a page that offers the Perfmon, it also has
 * a button that shows or hides it.
 *
 * The view handles the page's own keys. Escape pauses the game, or plays it
 * on, and M turns the sound off or on. A click outside the menu plays the
 * game on too. The view leaves a key alone if the game has already handled
 * it, such as Escape to go back in a menu of its own. The game marks such a
 * key with `preventDefault`.
 *
 * The menu is marked as a modal dialog (`aria-modal`). While it shows,
 * `listenToKeys` leaves every key to it, so a game that handles Escape
 * itself doesn't keep the menu from closing.
 */
export function GamePageView({ model }: GamePageViewBindings): Element {
    // Whether the menu showed at the last refresh, so the menu's first button receives the focus as the menu opens
    let wasPaused = false;
    let resumeButton: HTMLButtonElement | undefined;
    window.addEventListener('keydown', onKeyDown);

    return (
        <div class="game-page-layer" onRefresh={focusMenuWhenItOpens} onDestroyed={() => window.removeEventListener('keydown', onKeyDown)}>
            <button type="button" class="game-page-pause" aria-label="Pause" title="Pause (Escape)" visible={() => !model.isPaused} onClick={model.pause} />
            <p class="game-page-muted" visible={() => model.isMuted && !model.isPaused} text="Sound off (M)" />
            <div class="game-page-paused" visible={() => model.isPaused} onClick={resumeWhenBackdropClicked}>
                <div class="game-page-menu" role="dialog" aria-modal="true" aria-label="Paused">
                    <p class="game-page-heading" text="Paused" />
                    <button type="button" ref={(e) => { resumeButton = e; }} onClick={model.resume} text="Play on" />
                    <label class="game-page-volume">
                        <span text="Music" />
                        <input
                            type="range"
                            min="0"
                            max={String(VOLUME_STEPS)}
                            step="1"
                            valueAsNumber={() => Math.round(model.musicVolume * VOLUME_STEPS)}
                            onInput={(event) => { model.musicVolume = (event.currentTarget as HTMLInputElement).valueAsNumber / VOLUME_STEPS; }}
                        />
                    </label>
                    <label class="game-page-volume">
                        <span text="Sound effects" />
                        <input
                            type="range"
                            min="0"
                            max={String(VOLUME_STEPS)}
                            step="1"
                            valueAsNumber={() => Math.round(model.sfxVolume * VOLUME_STEPS)}
                            onInput={(event) => { model.sfxVolume = (event.currentTarget as HTMLInputElement).valueAsNumber / VOLUME_STEPS; }}
                        />
                    </label>
                    <button type="button" onClick={model.toggleMute} text={() => (model.isMuted ? 'Sound: off' : 'Sound: on')} />
                    <button
                        type="button"
                        visible={model.hasPerfmon}
                        onClick={model.togglePerfmon}
                        text={() => (model.isPerfmonOpen ? 'Performance: shown' : 'Performance: hidden')}
                    />
                    <p class="game-page-note" text="Escape plays on. M turns the sound off or on." />
                </div>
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

    /** Plays on for a click on the dark area round the menu, and leaves a click inside the menu to the menu's own controls. */
    function resumeWhenBackdropClicked(e: MouseEvent): void {
        if (e.target === e.currentTarget) model.resume();
    }

    /** Moves the focus to the menu's first button as the menu opens, so the keyboard works in the menu at once. */
    function focusMenuWhenItOpens(): void {
        if (model.isPaused === wasPaused) return;
        wasPaused = model.isPaused;
        if (wasPaused) resumeButton?.focus();
    }
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** How many steps each volume slider has above off. Each is a tenth of the volume. */
const VOLUME_STEPS = 10;
