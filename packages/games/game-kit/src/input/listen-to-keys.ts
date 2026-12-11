// ---------------------------------------------------------------------------
// Options
// ---------------------------------------------------------------------------

/**
 * Which keys to listen for, and where to report them. Keys are named as
 * `KeyboardEvent.key` names them. A letter given in lower case works with
 * Shift too, unless its capital is listed as well.
 */
export interface KeysOptions<H extends string> {
    /**
     * Whether the keys are being taken. They aren't while the view plays only
     * to be watched. Even then, a key let go still counts, so none stays held.
     */
    isActive: () => boolean;
    /**
     * Whether these are the page's own keys, such as its pause menu's,
     * rather than the game's. Defaults to false. The page's keys work while
     * a dialog is open, since the dialog is the page's. They work while one
     * of its buttons has the focus, too. The page hears a key after the
     * game, and leaves it alone if the game has taken it. Read once.
     */
    isForPage?: boolean;
    /** What to do for each key pressed, once for each press, however long it stays down. */
    pressed?: Readonly<Record<string, () => void>>;
    /**
     * What to do for each key pressed, and again each time it repeats while
     * held. The key has to be pressed while `isActive` is true, so one held
     * as a menu opens doesn't run along it.
     */
    repeating?: Readonly<Record<string, () => void>>;
    /** The keys that work while held, and what each one holds. Several keys can hold the same thing. */
    held?: Readonly<Record<string, H>>;
    /** What is held has changed. Ask `isHeld` about each thing the keys can hold. */
    onHeldChanged?: (isHeld: (hold: H) => boolean) => void;
}

// ---------------------------------------------------------------------------
// Functions
// ---------------------------------------------------------------------------

/**
 * Listens to the keyboard, and returns a function that stops listening. It
 * only reports. What each key means is up to whoever calls it. For controls
 * that a gamepad works too, use `listenToControls`, which listens to both.
 *
 * A key can be in more than one of the tables. As it's pressed, its hold is
 * reported, then `pressed`, then `repeating`, as for a gamepad's buttons.
 *
 * It reports from the browser's key events, and from the window losing
 * focus, all of which come between frames. Stopping releases every hold,
 * and reports that from a microtask, once the code running has finished, so
 * it is safe to stop during a frame.
 *
 * A focused slider or button keeps the keys it uses itself, such as the
 * arrows and Space. So does an open dialog, such as the page's pause menu.
 * A key that closes a dialog can still be down afterwards. It doesn't
 * start a hold until it's pressed again, so it never reaches the game.
 *
 * It hears each key before the page does, and a key it takes is marked as
 * handled (`preventDefault`). So an entry that takes Escape, such as to go
 * back in a menu of its own, keeps the page from pausing on it, while
 * `isActive` says it takes keys. The page's own keys (`isForPage`) come
 * after that.
 */
export function listenToKeys<H extends string>(options: KeysOptions<H>): () => void {
    const { pressed = {}, repeating = {}, held = {}, onHeldChanged, isForPage = false } = options;
    // The keys down, as the table names them, and how many are down for each
    // hold. Several keys can be for one hold, which stays held while any of them is down
    const keysDown = new Set<string>();
    const holdCounts = new Map<H, number>();
    // The repeating keys still down since a press handled here, in lower case. The browser repeats any key held, whoever its press went to
    const keysToRepeat = new Set<string>();
    const isHeld = (hold: H): boolean => (holdCounts.get(hold) ?? 0) > 0;

    // The game hears a key in the capture phase, before the page's own listeners on the window
    const phase = { capture: !isForPage };
    window.addEventListener('keydown', onKeyDown, phase);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', releaseAll);
    return () => {
        window.removeEventListener('keydown', onKeyDown, phase);
        window.removeEventListener('keyup', onKeyUp);
        window.removeEventListener('blur', releaseAll);
        // A view may stop listening as it is destroyed, during a frame, so
        // what was held is released once the frame's code has finished
        queueMicrotask(releaseAll);
    };

    function onKeyDown(event: KeyboardEvent): void {
        const heldKey = findKey(held, event.key);
        const press = lookUp(pressed, event.key);
        const repeated = lookUp(repeating, event.key);
        if (heldKey === undefined && press === undefined && repeated === undefined) return;
        const name = event.key.toLowerCase();
        if (!isTaken(event)) {
            // Whatever takes it now, its repeats aren't for this listener until it's pressed again
            keysToRepeat.delete(name);
            return;
        }
        event.preventDefault();
        if (event.repeat) {
            // Only a press starts anything. A key that was pressed while a dialog was open is still down as the dialog
            // closes, and its repeats don't start a hold
            if (keysToRepeat.has(name)) repeated?.();
            return;
        }
        if (heldKey !== undefined && !keysDown.has(heldKey)) {
            keysDown.add(heldKey);
            const hold = held[heldKey];
            const count = holdCounts.get(hold) ?? 0;
            holdCounts.set(hold, count + 1);
            if (count === 0) onHeldChanged?.(isHeld);
        }
        press?.();
        if (repeated === undefined) return;
        keysToRepeat.add(name);
        repeated();
    }

    /** Whether this listener takes the key pressed, rather than leaving it to the browser, the page or the game. */
    function isTaken(event: KeyboardEvent): boolean {
        if (!options.isActive() || event.ctrlKey || event.metaKey || event.altKey) return false;
        if (isForPage) return !event.defaultPrevented && !isTextField(event.target);
        return !isTakenByTarget(event) && !isDialogOpen();
    }

    function onKeyUp(event: KeyboardEvent): void {
        keysToRepeat.delete(event.key.toLowerCase());
        const heldKey = findKey(held, event.key);
        if (heldKey === undefined || !keysDown.delete(heldKey)) return;
        const hold = held[heldKey];
        const count = (holdCounts.get(hold) ?? 1) - 1;
        holdCounts.set(hold, count);
        if (count === 0) onHeldChanged?.(isHeld);
    }

    /** Releases everything, as when the window loses focus and the keys' releases would go astray. */
    function releaseAll(): void {
        keysToRepeat.clear();
        if (keysDown.size === 0) return;
        keysDown.clear();
        holdCounts.clear();
        onHeldChanged?.(isHeld);
    }
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** The keys a focused control uses itself, by the kind of control. */
const SLIDER_KEYS = new Set(['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End', 'PageUp', 'PageDown']);
const BUTTON_KEYS = new Set([' ', 'Enter']);

/** What `table` says for `key`, or for its lower case. */
function lookUp<T>(table: Readonly<Record<string, T>>, key: string): T | undefined {
    return table[key] ?? table[key.toLowerCase()];
}

/** The name that `table` uses for `key`: the key itself, or its lower case, if the table has either. */
function findKey(table: Readonly<Record<string, unknown>>, key: string): string | undefined {
    if (table[key] !== undefined) return key;
    const lower = key.toLowerCase();
    return table[lower] === undefined ? undefined : lower;
}

/**
 * Whether the key belongs to the control it was pressed in. A text field
 * handles every key. A slider handles its arrows, and a button handles Space
 * and Enter.
 */
function isTakenByTarget(event: KeyboardEvent): boolean {
    const target = event.target;
    if (isTextField(target)) return true;
    if (target instanceof HTMLInputElement) return SLIDER_KEYS.has(event.key);
    if (target instanceof HTMLButtonElement) return BUTTON_KEYS.has(event.key);
    return false;
}

/** Whether `target` is something the visitor types or chooses in, which handles every key itself. A slider isn't. */
function isTextField(target: unknown): boolean {
    if (!(target instanceof HTMLElement)) return false;
    if (target.isContentEditable || target instanceof HTMLTextAreaElement || target instanceof HTMLSelectElement) return true;
    return target instanceof HTMLInputElement && target.type !== 'range';
}

/** Whether a dialog is open over the page, such as its pause menu. Its keys are its own. */
function isDialogOpen(): boolean {
    const dialogs = document.querySelectorAll('[aria-modal="true"]');
    for (let i = 0; i < dialogs.length; i++) {
        if (dialogs[i].getClientRects().length > 0) return true;
    }
    return false;
}
