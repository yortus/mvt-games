// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

/** Fills the whole screen with the page, which hides the browser's own bars. */
export interface FullScreen {
    /** Whether the browser can. An iPhone's can't. */
    readonly isSupported: boolean;
    /** Whether the page fills the screen now. The visitor can also leave with the browser's own way out, such as Escape. */
    readonly isOn: boolean;
    /** Fills the screen, or stops. Call it from a click, since browsers refuse it otherwise. */
    readonly toggle: () => void;
}

// ---------------------------------------------------------------------------
// Factory
// ---------------------------------------------------------------------------

export function createFullScreen(): FullScreen {
    return {
        isSupported: document.fullscreenEnabled === true,
        get isOn() {
            return document.fullscreenElement !== null;
        },
        toggle() {
            const change = document.fullscreenElement === null
                ? document.documentElement.requestFullscreen({ navigationUI: 'hide' })
                : document.exitFullscreen();
            // The browser may refuse, and the page then stays as it is
            change.catch(() => {});
        },
    };
}
