// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

/**
 * The gamepads connected to the visitor's device, read as one. A button
 * counts as down while it's down on any of them, so the player can pick up
 * whichever they like.
 *
 * The browser doesn't send an event when a gamepad's button is pressed. The
 * page has to read which buttons are down. So the page's loop calls `poll`
 * once each frame, before any model ticks, and every report comes from within
 * that call. A report can then change a model, as a key event can, since it
 * comes before the views update or refresh.
 *
 * It reads only the gamepads that the browser has a standard layout for
 * (`mapping` is `'standard'`). On any other, a button's number doesn't say
 * where the button is. The browser hides a gamepad from the page until the
 * player presses one of its buttons, and that press counts.
 */
export interface Gamepads {
    /**
     * Reads the gamepads, and reports what has changed to each listener.
     * Call it once each frame, before the models tick. `deltaMs` is the time
     * since the last call, which times the repeats of a button held down.
     *
     * While the window doesn't have the focus, every button counts as up, so
     * a hold ends as the window loses the focus, as a key's does.
     */
    readonly poll: (deltaMs: number) => void;
    /**
     * Reports to `options` from the next `poll` on, and returns a function
     * that stops. Stopping releases every hold, and reports that from a
     * microtask, once the code running has finished, so it is safe to stop
     * during a frame.
     */
    readonly listen: <H extends string>(options: GamepadsListenOptions<H>) => () => void;
}

/**
 * A gamepad's button, named as an Xbox controller names it. Any other
 * gamepad has a button in the same place, such as Cross for `'a'` on a
 * PlayStation controller.
 *
 * `'left-stick'` and `'right-stick'` are a stick pressed down. The four
 * directions are the d-pad's, and either stick holds them too, one or two at
 * a time, as it's pushed, so the player can steer with either hand.
 */
export type GamepadButtonName =
    | 'a' | 'b' | 'x' | 'y'
    | 'left-shoulder' | 'right-shoulder' | 'left-trigger' | 'right-trigger'
    | 'back' | 'start' | 'left-stick' | 'right-stick'
    | 'up' | 'down' | 'left' | 'right';

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

/** Every button of a gamepad, in the order of the browser's standard layout. */
export const GAMEPAD_BUTTONS: readonly GamepadButtonName[] = [
    'a', 'b', 'x', 'y', 'left-shoulder', 'right-shoulder', 'left-trigger', 'right-trigger',
    'back', 'start', 'left-stick', 'right-stick', 'up', 'down', 'left', 'right',
];

// ---------------------------------------------------------------------------
// Options
// ---------------------------------------------------------------------------

/** Which buttons to listen for, and where to report them. */
export interface GamepadsListenOptions<H extends string> {
    /**
     * Whether presses are handled. Even while they aren't, a button released
     * still counts, so it never stays held. A button that is already down
     * when this turns true has to be pressed again. A direction doesn't, so
     * a stick that is already pushed steers at once.
     *
     * Every listener's is read before anything is reported. So a press that
     * closes a menu never reaches the game behind it as well.
     */
    readonly isActive: () => boolean;
    /** Any button has been pressed, whichever it is. */
    readonly onAnyPressed?: () => void;
    /** What to do for each button pressed, once for each press, however long it stays down. */
    readonly pressed?: Readonly<Partial<Record<GamepadButtonName, () => void>>>;
    /**
     * What to do for each button pressed, and again at a steady rate once it
     * has been held a moment, as a key repeats. Even a direction has to be
     * pressed while `isActive` is true, so a stick held as a menu opens
     * doesn't run along it.
     */
    readonly repeating?: Readonly<Partial<Record<GamepadButtonName, () => void>>>;
    /** The buttons that work while held, and what each one holds. Several buttons can hold the same thing. */
    readonly held?: Readonly<Partial<Record<GamepadButtonName, H>>>;
    /** The buttons held have changed. Ask `isHeld` about each thing they can hold. */
    readonly onHeldChanged?: (isHeld: (hold: H) => boolean) => void;
    /**
     * How far left or right is held has changed, from -1, all the way left,
     * to 1, all the way right. The d-pad holds it all the way, and a stick
     * as far as it's pushed. It's reported before `onHeldChanged`.
     */
    readonly onXAmountChanged?: (amount: number) => void;
}

// ---------------------------------------------------------------------------
// Factory
// ---------------------------------------------------------------------------

/** Creates the page's gamepads. A page needs only one, which its loop polls. */
export function createGamepads(): Gamepads {
    /** What is down, with a bit for each button, by its place in `GAMEPAD_BUTTONS`. */
    let downBits = 0;
    /** The buttons pressed since the last poll. */
    let pressedBits = 0;
    /** The buttons pressed since the last poll, and those that repeat in this one. */
    let repeatedBits = 0;
    let xAmount = 0;
    /** How long each button has been down, in the order of `GAMEPAD_BUTTONS`. */
    const downMs: number[] = GAMEPAD_BUTTONS.map(() => 0);
    /** The sector each stick is pushed into: each gamepad's left stick, then its right, in the order of the gamepads. */
    const stickSectors: number[] = [];
    // Replaced as it changes, never changed in place, since a report may start or stop a listener
    let listeners: readonly Listener[] = [];

    return {
        poll(deltaMs) {
            const previousBits = downBits;
            const previousXAmount = xAmount;
            readGamepads();
            // Every gamepad is at rest, and was at the last poll, as while the player uses the keyboard
            if (downBits === 0 && previousBits === 0 && xAmount === 0 && previousXAmount === 0) return;

            pressedBits = downBits & ~previousBits;
            repeatedBits = pressedBits;
            for (let i = 0; i < GAMEPAD_BUTTONS.length; i++) {
                const bit = 1 << i;
                if ((downBits & bit) === 0 || (pressedBits & bit) !== 0) {
                    downMs[i] = 0;
                    continue;
                }
                const repeatsBefore = countRepeats(downMs[i]);
                downMs[i] += deltaMs;
                if (countRepeats(downMs[i]) > repeatsBefore) repeatedBits |= bit;
            }

            const current = listeners;
            for (let i = 0; i < current.length; i++) current[i].readActive();
            for (let i = 0; i < current.length; i++) current[i].report();
        },

        listen(options) {
            const listener = createListener(options);
            listeners = [...listeners, listener];
            return () => {
                listeners = listeners.filter((other) => other !== listener);
                listener.stop();
            };
        },
    };

    /** Reads what is down on every gamepad, and how far left or right is held. */
    function readGamepads(): void {
        downBits = 0;
        xAmount = 0;
        const pads = document.hasFocus() ? findGamepads() : NO_GAMEPADS;
        const count = Math.max(pads.length, stickSectors.length / STICK_COUNT);
        for (let i = 0; i < count; i++) {
            const pad = pads[i] ?? undefined;
            if (pad === undefined || pad.mapping !== 'standard') {
                for (let j = 0; j < STICK_COUNT; j++) stickSectors[i * STICK_COUNT + j] = CENTRED;
                continue;
            }
            for (let j = 0; j < GAMEPAD_BUTTONS.length; j++) {
                if (pad.buttons[j]?.pressed === true) downBits |= 1 << j;
            }
            // The d-pad holds left or right all the way
            const isLeft = pad.buttons[LEFT]?.pressed === true;
            const isRight = pad.buttons[RIGHT]?.pressed === true;
            if (isLeft !== isRight) holdXAmount(isLeft ? -1 : 1);
            for (let j = 0; j < STICK_COUNT; j++) {
                // Each stick has two axes, across and then down
                const stickX = pad.axes[j * 2] ?? 0;
                const stickY = pad.axes[j * 2 + 1] ?? 0;
                const index = i * STICK_COUNT + j;
                const sector = findStickSector(stickX, stickY, stickSectors[index] ?? CENTRED);
                stickSectors[index] = sector;
                if (sector !== CENTRED) downBits |= SECTOR_BITS[sector];
                holdXAmount(toAmount(stickX));
            }
        }
    }

    /** Holds left or right by `amount`, unless something else already holds it further. */
    function holdXAmount(amount: number): void {
        if (Math.abs(amount) > Math.abs(xAmount)) xAmount = amount;
    }

    function createListener<H extends string>(options: GamepadsListenOptions<H>): Listener {
        const { onAnyPressed, pressed, repeating, held, onHeldChanged, onXAmountChanged } = options;
        const holdBits = findBits(held);
        let isActive = false;
        let isStopped = false;
        let heldBits = 0;
        // The buttons still down since a press that this listener handled, which can repeat
        let repeatableBits = 0;
        let amount = 0;

        return {
            readActive() {
                isActive = options.isActive();
            },

            report() {
                // Another listener's report may have stopped this one
                if (isStopped) return;
                if (isActive && pressedBits !== 0) onAnyPressed?.();
                // The amount before the rest, so a direction's report never comes before how far it's held
                if ((isActive || xAmount === 0) && amount !== xAmount) {
                    amount = xAmount;
                    onXAmountChanged?.(amount);
                }
                let nextBits = heldBits & downBits;
                if (isActive) nextBits |= (pressedBits | (downBits & DIRECTION_BITS)) & holdBits;
                if (nextBits !== heldBits) {
                    heldBits = nextBits;
                    onHeldChanged?.(isHeld);
                }
                repeatableBits = isActive ? (repeatableBits | pressedBits) & downBits : 0;
                if (!isActive || repeatedBits === 0) return;
                for (let i = 0; i < GAMEPAD_BUTTONS.length; i++) {
                    // One of its own reports may have stopped it, too
                    if (isStopped) return;
                    const bit = 1 << i;
                    if ((pressedBits & bit) !== 0) pressed?.[GAMEPAD_BUTTONS[i]]?.();
                    if ((repeatedBits & repeatableBits & bit) !== 0) repeating?.[GAMEPAD_BUTTONS[i]]?.();
                }
            },

            stop() {
                isStopped = true;
                queueMicrotask(() => {
                    if (amount !== 0) {
                        amount = 0;
                        onXAmountChanged?.(0);
                    }
                    if (heldBits === 0) return;
                    heldBits = 0;
                    onHeldChanged?.(isHeld);
                });
            },
        };

        function isHeld(hold: H): boolean {
            for (let i = 0; i < GAMEPAD_BUTTONS.length; i++) {
                if ((heldBits & (1 << i)) !== 0 && held?.[GAMEPAD_BUTTONS[i]] === hold) return true;
            }
            return false;
        }
    }
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** One call of `listen`, for a poll to report to. */
interface Listener {
    /** Reads whether it handles presses, before anything is reported. */
    readonly readActive: () => void;
    /** Reports what has changed since the last poll. */
    readonly report: () => void;
    readonly stop: () => void;
}

const LEFT = GAMEPAD_BUTTONS.indexOf('left');
const RIGHT = GAMEPAD_BUTTONS.indexOf('right');
const UP_BIT = 1 << GAMEPAD_BUTTONS.indexOf('up');
const DOWN_BIT = 1 << GAMEPAD_BUTTONS.indexOf('down');
const LEFT_BIT = 1 << LEFT;
const RIGHT_BIT = 1 << RIGHT;
const DIRECTION_BITS = UP_BIT | DOWN_BIT | LEFT_BIT | RIGHT_BIT;

/** The directions that a stick holds in each sector, an eighth of a turn each, clockwise from up. */
const SECTOR_BITS: readonly number[] = [
    UP_BIT, UP_BIT | RIGHT_BIT, RIGHT_BIT, RIGHT_BIT | DOWN_BIT, DOWN_BIT, DOWN_BIT | LEFT_BIT, LEFT_BIT, LEFT_BIT | UP_BIT,
];

/** How many sticks a gamepad has, in the browser's standard layout. */
const STICK_COUNT = 2;

/** The sector of a stick that isn't pushed. */
const CENTRED = -1;

/**
 * How far a stick is pushed before it holds a direction, and how close to
 * its middle it comes before it stops. They differ, so a stick held near one
 * of them doesn't flicker.
 */
const STICK_STARTS_AT = 0.35;
const STICK_STOPS_AT = 0.25;

/** How far past a sector's edge a stick turns before it changes sector, in sectors, so it doesn't flicker at the edge either. */
const SECTOR_OVERLAP = 0.1;

/** How far left or right a stick can rest from its middle and still hold an amount of 0. Few sticks come back to exactly the middle. */
const STICK_DEAD_ZONE = 0.2;

/** How long a button is held before it repeats, and the time between its repeats. */
const REPEAT_AFTER_MS = 400;
const REPEAT_EVERY_MS = 100;

const NO_GAMEPADS: readonly undefined[] = [];

/** Returns the browser's gamepads, or an empty list where it doesn't offer them, such as on a page that isn't secure. */
// eslint-disable-next-line @mvtjs/no-null -- the browser lists an empty place as null, and readGamepads converts it as it reads each one
function findGamepads(): ArrayLike<Gamepad | null | undefined> {
    // TypeScript says it's always there
    const browser: Partial<Navigator> = navigator;
    if (browser.getGamepads === undefined) return NO_GAMEPADS;
    try {
        return browser.getGamepads();
    }
    catch {
        // The page is embedded in another, without permission for gamepads
        return NO_GAMEPADS;
    }
}

/** The sector a stick is pushed into, or `CENTRED`. `previous` is the one it was in. A stick's y runs down the screen. */
function findStickSector(x: number, y: number, previous: number): number {
    const distance = Math.hypot(x, y);
    if (distance < (previous === CENTRED ? STICK_STARTS_AT : STICK_STOPS_AT)) return CENTRED;
    // How far round from up, clockwise, in sectors
    const turn = Math.atan2(x, -y) / (Math.PI / 4);
    if (previous !== CENTRED) {
        const offset = Math.abs(turn - previous) % 8;
        if (Math.min(offset, 8 - offset) <= 0.5 + SECTOR_OVERLAP) return previous;
    }
    return (Math.round(turn) + 8) % 8;
}

/** How far left or right a stick holds: 0 in the dead zone, then growing smoothly from its edge. */
function toAmount(stickX: number): number {
    const distance = Math.abs(stickX);
    if (distance <= STICK_DEAD_ZONE) return 0;
    const amount = Math.min(1, (distance - STICK_DEAD_ZONE) / (1 - STICK_DEAD_ZONE));
    return stickX < 0 ? -amount : amount;
}

/** How many times a button held for `downMs` has repeated. */
function countRepeats(downMs: number): number {
    return downMs < REPEAT_AFTER_MS ? 0 : 1 + Math.floor((downMs - REPEAT_AFTER_MS) / REPEAT_EVERY_MS);
}

/** A bit for each button that `table` lists. */
function findBits(table: Readonly<Partial<Record<GamepadButtonName, unknown>>> | undefined): number {
    let bits = 0;
    for (let i = 0; i < GAMEPAD_BUTTONS.length; i++) {
        if (table?.[GAMEPAD_BUTTONS[i]] !== undefined) bits |= 1 << i;
    }
    return bits;
}
