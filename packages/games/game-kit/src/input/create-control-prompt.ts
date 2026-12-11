import { createComputed } from '@mvtjs/utils';
import { isTouchDevice } from '../device';
import type { ArcadeControl, ArcadeControls } from './arcade-controls';
import type { KeysAndButtons } from './control-table';
import { describeControl } from './describe-control';

// ---------------------------------------------------------------------------
// Options
// ---------------------------------------------------------------------------

export interface ControlPromptOptions {
    /** The session's arcade controls, which say what the player is using. */
    readonly controls: Pick<ArcadeControls, 'deviceInUse'>;
    /** The control that the prompt names: an arcade control, or an entry of your own table. */
    readonly control: ArcadeControl | KeysAndButtons;
    /** The prompt's text, with the name of the key or the button to press. */
    readonly text: (name: string) => string;
    /** The text for a touch screen, where there's no key to name. Without it, the touch screen shows `text` too. */
    readonly touchText?: string;
}

// ---------------------------------------------------------------------------
// Factory
// ---------------------------------------------------------------------------

/**
 * Creates a prompt that says which key or button to press, such as "Press
 * Enter to restart", and returns a function that reads its text. The text
 * changes as the player goes from the keyboard to a gamepad and back, so
 * read it on every refresh. It's only made again as the device changes.
 */
export function createControlPrompt({ controls, control, text, touchText }: ControlPromptOptions): () => string {
    const isTouch = isTouchDevice();
    return createComputed({
        watch: () => controls.deviceInUse,
        // A gamepad plays on a phone too, and then its buttons are what to name
        compute: (device) => (isTouch && touchText !== undefined && device !== 'gamepad' ? touchText : text(describeControl(control, device))),
    });
}
