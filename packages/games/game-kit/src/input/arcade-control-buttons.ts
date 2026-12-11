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
 * A gamepad's buttons for the arcade controls. They are the d-pad, which the
 * left stick holds too, then A or the right trigger, B and Back.
 */
export const ARCADE_CONTROL_BUTTONS: ArcadeControlButtons = {
    left: ['left'],
    right: ['right'],
    up: ['up'],
    down: ['down'],
    primary: ['a', 'right-trigger'],
    secondary: ['b'],
    restart: ['back'],
};
