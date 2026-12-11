import { ARCADE_CONTROL_BUTTONS } from './arcade-control-buttons';
import type { ArcadeControlKeys } from './arcade-control-keys';
import { GAMEPAD_BUTTONS, type GamepadButtonName, type Gamepads } from './gamepads';
import { listenToKeys } from './listen-to-keys';

// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

/** One of the arcade controls. Each is a direction on the d-pad, one of the two buttons, or Restart. */
export type ArcadeControl = 'left' | 'right' | 'up' | 'down' | 'primary' | 'secondary' | 'restart';

/**
 * Where a control is held from. It can be the keyboard, a gamepad or the
 * touch controls. It can also be a script, such as a thumbnail's input. Each
 * source is counted on its own. So a control stays held while any source
 * holds it.
 */
export type ArcadeControlSource = 'keyboard' | 'gamepad' | 'touch' | 'script';

/** Where the arcade controls report. Each control is reported only as it changes. */
export interface ArcadeControlsListener {
    /** The direction held left or right has changed. */
    readonly onXDirectionChanged?: (direction: 'left' | 'none' | 'right') => void;
    /** How far left or right is held has changed, from -1, all the way left, to 1, all the way right. */
    readonly onXAmountChanged?: (amount: number) => void;
    /** The direction held up or down has changed. */
    readonly onYDirectionChanged?: (direction: 'up' | 'none' | 'down') => void;
    readonly onPrimaryButtonChanged?: (pressed: boolean) => void;
    readonly onSecondaryButtonChanged?: (pressed: boolean) => void;
    readonly onRestartButtonChanged?: (pressed: boolean) => void;
}

/**
 * The arcade controls. They are a d-pad, two buttons and Restart, like the
 * stick and buttons on an arcade cabinet. They are virtual. The player holds
 * them from the keyboard, from a gamepad or from the host's on-screen
 * controls. A game's wiring defines what each one means.
 */
export interface ArcadeControls {
    /** The direction held left or right. With both held, the one pressed last wins. */
    readonly xDirection: 'left' | 'none' | 'right';
    /**
     * How far left or right is held, from -1, all the way left, to 1, all
     * the way right. A key holds it all the way. A gamepad's stick, the touch
     * joystick and the left-right pad hold it as far as the thumb is from
     * their middle, so a game that steers can turn gently. Held from several
     * sources, their amounts add up, to no more than all the way.
     */
    readonly xAmount: number;
    /** The direction held up or down. With both held, the one pressed last wins. */
    readonly yDirection: 'up' | 'none' | 'down';
    /**
     * The source that the player last used, which says what they have in
     * their hands. Any key or any gamepad's button counts, whether or not it
     * holds a control, and even while presses aren't handled, as in a pause
     * menu. It's `'keyboard'` until something else is pressed, and again once
     * a gamepad in use disconnects. Pass it to `describeControl`, for a
     * prompt that names a key or a gamepad's button, whichever the player is
     * using.
     */
    readonly latestSource: ArcadeControlSource;
    /** Whether `control` is held from any source. */
    readonly isHeld: (control: ArcadeControl) => boolean;
    /** Sets whether `control` is held from `source`. */
    readonly setHeld: (source: ArcadeControlSource, control: ArcadeControl, isHeld: boolean) => void;
    /** Sets the direction held left or right from `source`, or neither, as a d-pad reports it. */
    readonly setXDirection: (source: ArcadeControlSource, direction: 'left' | 'none' | 'right') => void;
    /**
     * Sets how far left or right is held from `source`, from -1 to 1, as a
     * stick reports it. From then on, the source's amount is this one, not
     * the direction it holds. It doesn't set the direction, which the source
     * sets with `setXDirection`.
     */
    readonly setXAmount: (source: ArcadeControlSource, amount: number) => void;
    /** Sets the direction held up or down from `source`, or neither, as a d-pad reports it. */
    readonly setYDirection: (source: ArcadeControlSource, direction: 'up' | 'none' | 'down') => void;
    /**
     * Reports each change to `listener` from now on, and returns a function
     * that stops. It reports nothing as it starts, even for a control already
     * held, since it may be called during a frame.
     */
    readonly listen: (listener: ArcadeControlsListener) => () => void;
    /** Stops listening to the keyboard and the gamepads, and stops reporting to every listener. */
    readonly destroy: () => void;
}

// ---------------------------------------------------------------------------
// Options
// ---------------------------------------------------------------------------

export interface ArcadeControlsOptions {
    /** The keys for each control. Without them, it doesn't listen to the keyboard. */
    readonly keys?: ArcadeControlKeys;
    /**
     * The page's gamepads, which hold the controls with the buttons in
     * `ARCADE_CONTROL_BUTTONS`. The page polls them. Without them, the
     * controls aren't held from a gamepad.
     */
    readonly gamepads?: Gamepads;
    /**
     * Whether presses of the keys and the gamepads' buttons are handled. For
     * example, they aren't while the game is paused. One released still
     * counts when presses aren't handled. So a key held across a pause stays
     * held, and a key released during one is released.
     */
    readonly isActive?: () => boolean;
}

// ---------------------------------------------------------------------------
// Factory
// ---------------------------------------------------------------------------

/**
 * Creates the arcade controls, and listens to the keys in `options.keys`
 * and to `options.gamepads` until they are destroyed.
 *
 * They report only from within the call that changed them. That call is a
 * key event's listener, the page's poll of the gamepads, or a call to
 * `setHeld`. So they report between ticks whenever their callers do.
 * Creating them, listening to them, destroying them and pausing the game
 * don't report anything. The page does all four during its frame.
 */
export function createArcadeControls(options: ArcadeControlsOptions = {}): ArcadeControls {
    // For each control, a bit for each source it is held from
    const holders: Record<ArcadeControl, number> = { left: 0, right: 0, up: 0, down: 0, primary: 0, secondary: 0, restart: 0 };
    // The direction on each axis pressed last. It wins while both are held
    let latestX: 'left' | 'right' = 'left';
    let latestY: 'up' | 'down' = 'up';
    let xDirection: 'left' | 'none' | 'right' = 'none';
    let yDirection: 'up' | 'none' | 'down' = 'none';
    let latestSource: ArcadeControlSource = 'keyboard';
    // How far left or right each source holds, for the sources that have said, as a stick does
    const xAmounts: Record<ArcadeControlSource, number> = { keyboard: 0, gamepad: 0, touch: 0, script: 0 };
    let sourcesWithXAmount = 0;
    let xAmount = 0;
    const listeners: ArcadeControlsListener[] = [];

    // These listen first, so whatever a press changes finds its source already set
    const stopFollowingKeys = options.keys === undefined ? undefined : followLatestKey();
    const stopFollowingGamepads = options.gamepads === undefined ? undefined : followLatestButton(options.gamepads);

    const keys = options.keys;
    const stopKeys = keys === undefined
        ? undefined
        : listenToKeys<ArcadeControl>({
                isActive: options.isActive ?? (() => true),
                pressed: {},
                repeating: {},
                held: toHeldTable(keys),
                onHeldChanged: (isKeyHeld) => {
                    for (let i = 0; i < CONTROLS.length; i++) setHeld('keyboard', CONTROLS[i], isKeyHeld(CONTROLS[i]));
                },
            });
    const stopGamepads = options.gamepads === undefined ? undefined : listenToGamepads(options.gamepads);

    const controls: ArcadeControls = {
        get xDirection() {
            return xDirection;
        },
        get xAmount() {
            return xAmount;
        },
        get yDirection() {
            return yDirection;
        },
        get latestSource() {
            return latestSource;
        },
        isHeld: (control) => holders[control] !== 0,
        setHeld,

        setXDirection(source, direction) {
            // The new direction is set before the old one is released, so the axis never passes through 'none'
            if (direction !== 'none') setHeld(source, direction, true);
            if (direction !== 'left') setHeld(source, 'left', false);
            if (direction !== 'right') setHeld(source, 'right', false);
        },

        setXAmount,

        setYDirection(source, direction) {
            if (direction !== 'none') setHeld(source, direction, true);
            if (direction !== 'up') setHeld(source, 'up', false);
            if (direction !== 'down') setHeld(source, 'down', false);
        },

        listen(listener) {
            listeners.push(listener);
            return () => {
                const index = listeners.indexOf(listener);
                if (index >= 0) listeners.splice(index, 1);
            };
        },

        destroy() {
            // The listeners are removed first, so the release of the keys and buttons, which is reported later, calls none of them
            listeners.length = 0;
            stopFollowingKeys?.();
            stopFollowingGamepads?.();
            stopKeys?.();
            stopGamepads?.();
        },
    };

    return controls;

    /** Sets the latest source as any key is pressed, until the function it returns is called. */
    function followLatestKey(): () => void {
        window.addEventListener('keydown', followKey, { capture: true });
        return () => window.removeEventListener('keydown', followKey, { capture: true });
    }

    function followKey(e: KeyboardEvent): void {
        // A key held down repeats, which isn't a press, and a browser's own shortcut, such as Ctrl and a key, isn't for the game
        if (!e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey) latestSource = 'keyboard';
    }

    /** Sets the latest source as any of `gamepads`' buttons is pressed, and as one disconnects, until the function it returns is called. */
    function followLatestButton(gamepads: Gamepads): () => void {
        const pressed: Partial<Record<GamepadButtonName, () => void>> = {};
        for (let i = 0; i < GAMEPAD_BUTTONS.length; i++) pressed[GAMEPAD_BUTTONS[i]] = followButton;
        const stop = gamepads.listen({ isActive: () => true, pressed });
        window.addEventListener('gamepaddisconnected', followLostGamepad);
        return () => {
            stop();
            window.removeEventListener('gamepaddisconnected', followLostGamepad);
        };
    }

    function followButton(): void {
        latestSource = 'gamepad';
    }

    function followLostGamepad(): void {
        if (latestSource === 'gamepad') latestSource = 'keyboard';
    }

    /** Holds the controls from `gamepads`, until the function it returns is called. */
    function listenToGamepads(gamepads: Gamepads): () => void {
        // A stick says how far it's pushed, so from the start this source's amount is the one reported, not its direction's
        setXAmount('gamepad', 0);
        return gamepads.listen<ArcadeControl>({
            isActive: options.isActive ?? (() => true),
            held: GAMEPAD_HELD,
            onXAmountChanged: (amount) => setXAmount('gamepad', amount),
            onHeldChanged: (isButtonHeld) => {
                // What is held is set before the rest is released, so a stick swung from left to right never passes through 'none'
                for (let i = 0; i < CONTROLS.length; i++) {
                    if (isButtonHeld(CONTROLS[i])) setHeld('gamepad', CONTROLS[i], true);
                }
                for (let i = 0; i < CONTROLS.length; i++) {
                    if (!isButtonHeld(CONTROLS[i])) setHeld('gamepad', CONTROLS[i], false);
                }
            },
        });
    }

    function setXAmount(source: ArcadeControlSource, amount: number): void {
        xAmounts[source] = Math.max(-1, Math.min(1, amount));
        sourcesWithXAmount |= SOURCE_BITS[source];
        followXAmount();
    }

    function setHeld(source: ArcadeControlSource, control: ArcadeControl, isHeld: boolean): void {
        const bit = SOURCE_BITS[source];
        // Set before anything is reported, so a listener that reads it finds the source of this press
        if (isHeld && (holders[control] & bit) === 0) latestSource = source;
        const wasHeld = holders[control] !== 0;
        holders[control] = isHeld ? holders[control] | bit : holders[control] & ~bit;
        // If it is still held from some source, or still held from none, nothing changed.
        // From here on, the hold equals isHeld
        if ((holders[control] !== 0) === wasHeld) return;
        switch (control) {
            case 'left':
            case 'right':
                if (isHeld) latestX = control;
                followX();
                return;
            case 'up':
            case 'down':
                if (isHeld) latestY = control;
                followY();
                return;
            case 'primary':
                for (let i = 0; i < listeners.length; i++) listeners[i].onPrimaryButtonChanged?.(isHeld);
                return;
            case 'secondary':
                for (let i = 0; i < listeners.length; i++) listeners[i].onSecondaryButtonChanged?.(isHeld);
                return;
            case 'restart':
                for (let i = 0; i < listeners.length; i++) listeners[i].onRestartButtonChanged?.(isHeld);
                return;
        }
    }

    function followX(): void {
        const left = holders.left !== 0;
        const right = holders.right !== 0;
        const next = left && right ? latestX : left ? 'left' : right ? 'right' : 'none';
        if (next !== xDirection) {
            xDirection = next;
            for (let i = 0; i < listeners.length; i++) listeners[i].onXDirectionChanged?.(next);
        }
        followXAmount();
    }

    /** Adds up how far each source holds left or right. A source that hasn't given an amount holds its direction all the way. */
    function followXAmount(): void {
        let total = 0;
        for (let i = 0; i < SOURCES.length; i++) {
            const source = SOURCES[i];
            const bit = SOURCE_BITS[source];
            if ((sourcesWithXAmount & bit) !== 0) {
                total += xAmounts[source];
                continue;
            }
            const left = (holders.left & bit) !== 0;
            const right = (holders.right & bit) !== 0;
            total += left && right ? (latestX === 'left' ? -1 : 1) : left ? -1 : right ? 1 : 0;
        }
        const next = Math.max(-1, Math.min(1, total));
        if (next === xAmount) return;
        xAmount = next;
        for (let i = 0; i < listeners.length; i++) listeners[i].onXAmountChanged?.(next);
    }

    function followY(): void {
        const up = holders.up !== 0;
        const down = holders.down !== 0;
        const next = up && down ? latestY : up ? 'up' : down ? 'down' : 'none';
        if (next === yDirection) return;
        yDirection = next;
        for (let i = 0; i < listeners.length; i++) listeners[i].onYDirectionChanged?.(next);
    }
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

const CONTROLS: readonly ArcadeControl[] = ['left', 'right', 'up', 'down', 'primary', 'secondary', 'restart'];

const SOURCES: readonly ArcadeControlSource[] = ['keyboard', 'gamepad', 'touch', 'script'];

/** Each source's bit in a control's holders. */
const SOURCE_BITS: Readonly<Record<ArcadeControlSource, number>> = { keyboard: 1 << 0, gamepad: 1 << 1, touch: 1 << 2, script: 1 << 3 };

/** The control for each of a gamepad's buttons. */
const GAMEPAD_HELD: Readonly<Partial<Record<GamepadButtonName, ArcadeControl>>> = toHeldTable(ARCADE_CONTROL_BUTTONS);

/** A table of keys or buttons turned round, for whatever listens to them: the control for each one. */
function toHeldTable<N extends string>(table: Readonly<Record<ArcadeControl, readonly N[]>>): Record<N, ArcadeControl> {
    const held = {} as Record<N, ArcadeControl>;
    for (let i = 0; i < CONTROLS.length; i++) {
        const control = CONTROLS[i];
        const names = table[control];
        for (let j = 0; j < names.length; j++) held[names[j]] = control;
    }
    return held;
}
