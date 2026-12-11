// A stand-in gamepad, for the tests of this folder

// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

/** A gamepad that a test plays. It sets what is down, and the next poll reads it. */
export interface FakeGamepad {
    /** The buttons down, by their number in the browser's standard layout. */
    down: readonly number[];
    /** Where the left stick is, from -1 to 1 each way. Its second number runs down the screen. */
    leftStick: readonly [number, number];
    /** Where the right stick is, the same way. */
    rightStick: readonly [number, number];
    /** The browser's name for its layout. */
    mapping: GamepadMappingType;
    /** Whether the browser lists it. */
    isConnected: boolean;
}

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

/** Buttons' numbers in the browser's standard layout, which the W3C's Gamepad specification sets. */
export const STANDARD_BUTTON = { a: 0, b: 1, rightTrigger: 7, back: 8, start: 9, up: 12, down: 13, left: 14, right: 15 } as const;

// ---------------------------------------------------------------------------
// Functions
// ---------------------------------------------------------------------------

/**
 * Puts `count` stand-in gamepads in the browser, in place of its own, and
 * returns them. They are at rest. Call `uninstallFakeGamepads` afterwards.
 */
export function installFakeGamepads(count = 1): FakeGamepad[] {
    const fakes: FakeGamepad[] = [];
    for (let i = 0; i < count; i++) fakes.push({ down: [], leftStick: [0, 0], rightStick: [0, 0], mapping: 'standard', isConnected: true });
    Object.defineProperty(navigator, 'getGamepads', {
        configurable: true,
        value: () => fakes.map((fake) => {
            // eslint-disable-next-line @mvtjs/no-null -- the browser lists a gamepad that has gone as null
            if (!fake.isConnected) return null;
            return {
                mapping: fake.mapping,
                axes: [...fake.leftStick, ...fake.rightStick],
                buttons: Array.from({ length: 17 }, (_, i) => ({ pressed: fake.down.includes(i) })),
            };
        }),
    });
    return fakes;
}

/** Removes the stand-in gamepads. */
export function uninstallFakeGamepads(): void {
    Reflect.deleteProperty(navigator, 'getGamepads');
}
