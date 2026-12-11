import type { GamepadButtonName } from './gamepads';

/**
 * Names a gamepad's button in words, as an Xbox controller labels it, such
 * as `'A'`, or `'RT'` for the right trigger. The words are plain ASCII, so a
 * pixel font can show them.
 */
export function describeGamepadButton(button: GamepadButtonName): string {
    return BUTTON_LABELS[button];
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

const BUTTON_LABELS: Readonly<Record<GamepadButtonName, string>> = {
    'a': 'A',
    'b': 'B',
    'x': 'X',
    'y': 'Y',
    'left-shoulder': 'LB',
    'right-shoulder': 'RB',
    'left-trigger': 'LT',
    'right-trigger': 'RT',
    'back': 'Back',
    'start': 'Start',
    'left-stick': 'LS',
    'right-stick': 'RS',
    'up': 'Up',
    'down': 'Down',
    'left': 'Left',
    'right': 'Right',
};
