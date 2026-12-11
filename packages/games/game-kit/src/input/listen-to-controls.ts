import type { ControlTable } from './control-table';
import type { GamepadButtonName, Gamepads } from './gamepads';
import { listenToKeys } from './listen-to-keys';

// ---------------------------------------------------------------------------
// Options
// ---------------------------------------------------------------------------

/**
 * Which controls to listen for, and where to report them. Only the controls
 * named in `pressed`, `repeating` or `held` are listened to, so a table can
 * hold the controls of several screens. One control can be in all three. Its
 * hold is then reported first, then its press.
 *
 * Within one call, list a key or a button for only one of the controls it
 * listens to.
 */
export interface ControlsListenOptions<C extends string> {
    /** The keys and the gamepad buttons for each control. Read once. */
    readonly controls: ControlTable<C>;
    /**
     * The gamepads. They're the ones that the host passes to a game as it
     * starts, or the page's own for a page's controls. Without them, only the
     * keys work. Read once.
     */
    readonly gamepads?: Pick<Gamepads, 'listen'>;
    /**
     * Whether presses are handled. Even while they aren't, a key or a button
     * released still counts, so none stays held.
     */
    readonly isActive: () => boolean;
    /**
     * Whether these are the page's own controls, such as its pause menu's,
     * rather than the game's. Defaults to false. The game's keys don't work
     * while a dialog is open, and the page's do. The page also leaves alone
     * a key that the game has taken. Read once.
     */
    readonly isForPage?: boolean;
    /** What to do for each control pressed, once for each press, however long it stays down. */
    readonly pressed?: Readonly<Partial<Record<C, () => void>>>;
    /**
     * What to do for each control pressed, and again at a steady rate once
     * it has been held a moment, as for moving a menu's cursor. One already
     * held as `isActive` turns true has to be pressed again.
     */
    readonly repeating?: Readonly<Partial<Record<C, () => void>>>;
    /**
     * What to do as each control starts and stops being held. A control
     * stays held while any of its keys or buttons is down.
     */
    readonly held?: Readonly<Partial<Record<C, (isHeld: boolean) => void>>>;
}

// ---------------------------------------------------------------------------
// Functions
// ---------------------------------------------------------------------------

/**
 * Listens to controls that a key or a gamepad's button works, and returns a
 * function that stops listening. What each control means is up to whoever
 * calls it, and which key or button it was never comes into it.
 *
 * ```ts
 * const CONTROLS = { skip: { keys: ['Tab'], buttons: ['y'] } } satisfies ControlTable<string>;
 * const stopListening = listenToControls({
 *     controls: CONTROLS,
 *     gamepads,
 *     isActive: () => model.phase === 'scene',
 *     pressed: { skip: model.skipScene },
 * });
 * ```
 *
 * It suits the controls that a game has beside the arcade controls, and a
 * page's own menus. It reports from key events and from the page's poll of
 * the gamepads, which come between ticks. Stopping releases every hold, and
 * reports that from a microtask, once the code running has finished, so it's
 * safe to stop during a frame.
 */
export function listenToControls<C extends string>(options: ControlsListenOptions<C>): () => void {
    const { controls, gamepads, isActive, isForPage, pressed, repeating, held } = options;
    const names = Object.keys(controls) as C[];
    // The controls held from the keys, and from the gamepads
    const heldByKeys = new Set<C>();
    const heldByButtons = new Set<C>();

    const stopKeys = listenToKeys<C>({
        isActive,
        isForPage,
        pressed: spread(pressed, keysOf),
        repeating: spread(repeating, keysOf),
        held: spread(toNames(held), keysOf),
        onHeldChanged: (isHeld) => followHolds(heldByKeys, isHeld),
    });
    const stopGamepads = gamepads?.listen<C>({
        isActive,
        pressed: spread(pressed, buttonsOf),
        repeating: spread(repeating, buttonsOf),
        held: spread(toNames(held), buttonsOf),
        onHeldChanged: (isHeld) => followHolds(heldByButtons, isHeld),
    });
    return () => {
        stopKeys();
        stopGamepads?.();
    };

    function keysOf(control: C): readonly string[] {
        return controls[control].keys;
    }

    function buttonsOf(control: C): readonly GamepadButtonName[] {
        return controls[control].buttons;
    }

    /** Notes what one device holds now, and reports each control that this starts or stops being held. */
    function followHolds(heldByDevice: Set<C>, isHeldByDevice: (control: C) => boolean): void {
        for (let i = 0; i < names.length; i++) {
            const control = names[i];
            const wasHeld = heldByKeys.has(control) || heldByButtons.has(control);
            if (isHeldByDevice(control)) heldByDevice.add(control);
            else heldByDevice.delete(control);
            const isHeld = heldByKeys.has(control) || heldByButtons.has(control);
            if (isHeld !== wasHeld) held?.[control]?.(isHeld);
        }
    }

    /** `table`, which has a value for some controls, as a table with the value for each key or button that `inputsOf` lists for them. */
    function spread<N extends string, V>(table: Readonly<Partial<Record<C, V>>> | undefined, inputsOf: (control: C) => readonly N[]): Record<N, V> {
        const byInput = {} as Record<N, V>;
        for (let i = 0; i < names.length; i++) {
            const value = table?.[names[i]];
            if (value === undefined) continue;
            const inputs = inputsOf(names[i]);
            for (let j = 0; j < inputs.length; j++) byInput[inputs[j]] = value;
        }
        return byInput;
    }

    /** The controls in `table`, each with its own name, since a listener's holds are named. */
    function toNames(table: Readonly<Partial<Record<C, unknown>>> | undefined): Partial<Record<C, C>> {
        const named: Partial<Record<C, C>> = {};
        for (let i = 0; i < names.length; i++) {
            if (table?.[names[i]] !== undefined) named[names[i]] = names[i];
        }
        return named;
    }
}
