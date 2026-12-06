// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

/**
 * The state of a standalone game's page, apart from the game: whether the
 * player has paused the game, and whether they have turned the sound off.
 */
export interface GamePageModel {
    /** Whether the game stands still, with the pause overlay over it. */
    readonly isPaused: boolean;
    /** Whether every sound is off. */
    readonly isMuted: boolean;
    /** Pauses the game, or plays it on if it's paused. */
    togglePause: () => void;
    /** Plays the game on, if it's paused. */
    resume: () => void;
    /** Turns the sound off, or on again if it's off. */
    toggleMute: () => void;
}

// ---------------------------------------------------------------------------
// Options
// ---------------------------------------------------------------------------

export interface GamePageModelOptions {
    /** Whether the sound starts off, as the player left it on their last visit, say. */
    readonly isMuted: boolean;
}

// ---------------------------------------------------------------------------
// Factory
// ---------------------------------------------------------------------------

/** Creates the page's state, with the game playing. */
export function createGamePageModel(options: GamePageModelOptions): GamePageModel {
    let isPaused = false;
    let isMuted = options.isMuted;
    return {
        get isPaused() {
            return isPaused;
        },
        get isMuted() {
            return isMuted;
        },
        togglePause() {
            isPaused = !isPaused;
        },
        resume() {
            isPaused = false;
        },
        toggleMute() {
            isMuted = !isMuted;
        },
    };
}
