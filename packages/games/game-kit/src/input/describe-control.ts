import { ARCADE_CONTROL_TABLE } from './arcade-control-table';
import type { ArcadeControl } from './arcade-controls';
import type { KeysAndButtons } from './control-table';
import { describeGamepadButton } from './describe-gamepad-button';
import { describeKey } from './describe-key';
import type { ControlDevice } from './devices-in-use';

/**
 * Names a control in words, by its first key, or by its first button for a
 * gamepad. `control` is the name of an arcade control, or an entry of your
 * own table, such as `CONTROLS.skip`. A game uses it in text it shows, such
 * as "Press Enter to restart". The text then follows the table, so it can't
 * name a key or a button that does nothing. A control without one for
 * `device` is named by the other device's.
 *
 * To name what the player has in their hands, pass the arcade controls'
 * `deviceInUse`. Read it each time the text is drawn, since the player may
 * change from one to the other at any time, or use `createControlPrompt`.
 */
export function describeControl(control: ArcadeControl | KeysAndButtons, device: ControlDevice = 'keyboard'): string {
    const { keys, buttons } = typeof control === 'string' ? ARCADE_CONTROL_TABLE[control] : control;
    const isButtonNamed = buttons.length > 0 && (device === 'gamepad' || keys.length === 0);
    return isButtonNamed ? describeGamepadButton(buttons[0]) : describeKey(keys[0] ?? '');
}
