import type { ArcadeControl } from './arcade-controls';
import type { GamepadButtonName } from './gamepads';

// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

/** A gamepad's buttons for each arcade control. Several buttons can be for one control. */
export type ArcadeControlButtons = Readonly<Record<ArcadeControl, readonly GamepadButtonName[]>>;

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

/**
 * A gamepad's buttons for the arcade controls. They are the d-pad, which
 * either stick holds too, then A or a trigger, B or a shoulder button, and
 * Back. With a stick, a trigger and a shoulder button on each side, the
 * player can steer with either hand. The first button listed is the one a
 * prompt names.
 */
export const ARCADE_CONTROL_BUTTONS: ArcadeControlButtons = {
    left: ['left'],
    right: ['right'],
    up: ['up'],
    down: ['down'],
    primary: ['a', 'right-trigger', 'left-trigger'],
    secondary: ['b', 'right-shoulder', 'left-shoulder'],
    restart: ['back'],
};
