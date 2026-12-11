import { ARCADE_CONTROL_BUTTONS } from './arcade-control-buttons';
import { ARCADE_CONTROL_KEYS } from './arcade-control-keys';
import type { ArcadeControl, ArcadeControlSource } from './arcade-controls';
import { describeGamepadButton } from './describe-gamepad-button';
import { describeKey } from './describe-key';

/**
 * Names an arcade control in words, by its first key in the table, or by its
 * first button for the `'gamepad'` source. A game uses it in text it shows,
 * such as "Press Enter to restart". The text then follows the tables, so it
 * can't name a key or a button that does nothing.
 *
 * To name what the player has in their hands, pass the controls'
 * `latestSource`. Read it each time the text is drawn, since the player may
 * change from one to the other at any time.
 */
export function describeControl(control: ArcadeControl, source: ArcadeControlSource = 'keyboard'): string {
    return source === 'gamepad'
        ? describeGamepadButton(ARCADE_CONTROL_BUTTONS[control][0])
        : describeKey(ARCADE_CONTROL_KEYS[control][0]);
}
