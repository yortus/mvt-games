import type { GamepadButtonName } from './gamepads';

// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

/**
 * What works a control: its keys, as `KeyboardEvent.key` names them, and its
 * gamepad buttons. A letter listed in lower case works with Shift or Caps
 * Lock too. The first of each is the one that a prompt names
 * (`describeControl`). Either list can be empty.
 */
export interface KeysAndButtons {
    readonly keys: readonly string[];
    readonly buttons: readonly GamepadButtonName[];
}

/**
 * A table of controls, such as a pause menu's, with each control's keys and
 * gamepad buttons. It's the one place that names them. `listenToControls`
 * listens to them, and `describeControl` names them in a prompt.
 */
export type ControlTable<C extends string> = Readonly<Record<C, KeysAndButtons>>;
