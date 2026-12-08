// ---------------------------------------------------------------------------
// Functions
// ---------------------------------------------------------------------------

/**
 * Returns what to do when the form controls' calibration images are the only
 * ones that differ on a Mac. In any other case, it returns undefined.
 *
 * The calibration images are drawn only once the browser's build is known
 * to be the right one, so advice about Playwright's version would mislead
 * here. On a Mac, the system's scroll bar style changes the size of a
 * `<select>` and of a `<textarea>`. Only the form controls' images hold
 * those. v-snap starts the browser with classic scroll bars, so this
 * failure means that the browser used the system's style anyway.
 */
export function adviseScrollBars(options: {
    /** The names of the calibration images that differ. */
    readonly failed: readonly string[];
    /** Whether the browser runs on a Mac. */
    readonly isMac: boolean;
}): string | undefined {
    const { failed, isMac } = options;
    if (!isMac || failed.length === 0 || !failed.every((name) => CONTROLS_IMAGES.includes(name))) return undefined;
    return 'Only the form controls differ, and the browser is the right build. On a Mac, the system\'s scroll bar style changes the size of a <select> and of a <textarea>. '
        + 'By default, that style changes when you connect or disconnect a mouse. v-snap starts the browser with classic scroll bars whatever the setting says, '
        + 'so the browser may have used the system\'s style anyway. Please report this to v-snap, with your macOS version. '
        + 'Until it\'s fixed, set "Show scroll bars" to "Always", in System Settings under Appearance.';
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** The names of the calibration images that draw form controls. */
const CONTROLS_IMAGES: readonly string[] = ['controls', 'controls-dark'];
