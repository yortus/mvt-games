import type { Gamepads } from './gamepads';

// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

/** What a player presses controls on. A prompt names its key or its button. */
export type ControlDevice = 'keyboard' | 'gamepad';

/** What the player is playing on, judged by what they last touched. */
export interface DevicesInUse {
    /**
     * What the player last pressed something on, whose keys or buttons a
     * prompt should name. Any key or any gamepad button counts, whether or
     * not a control uses it. It's the keyboard until a gamepad is used, and
     * again once a gamepad in use disconnects.
     */
    readonly controlDevice: ControlDevice;
    /**
     * Whether the player moved the mouse, or clicked, more recently than
     * they pressed a key or a gamepad button. It's true at first. While it's
     * false, the mouse's cursor is only in the way, so a page can hide it.
     */
    readonly isMouseInUse: boolean;
    /** Stops listening. */
    readonly destroy: () => void;
}

// ---------------------------------------------------------------------------
// Options
// ---------------------------------------------------------------------------

export interface DevicesInUseOptions {
    /** The page's gamepads, which the page polls. Without them, the player is always on the keyboard. */
    readonly gamepads?: Pick<Gamepads, 'listen'>;
    /**
     * The player was on a gamepad, and one has disconnected, such as when
     * its battery runs out. A page can pause the game. It isn't called while
     * the player is on the keyboard.
     */
    readonly onGamepadLost?: () => void;
}

// ---------------------------------------------------------------------------
// Factory
// ---------------------------------------------------------------------------

/**
 * Follows which devices the player is using, until it's destroyed. It
 * follows them even while a game is paused, so a pause menu's prompts are
 * right too.
 */
export function createDevicesInUse({ gamepads, onGamepadLost }: DevicesInUseOptions = {}): DevicesInUse {
    let controlDevice: ControlDevice = 'keyboard';
    let isMouseInUse = true;

    const stopListening = gamepads?.listen({ isActive: () => true, onAnyPressed: noticeGamepad });
    // In the capture phase, so whatever a press changes finds the device already set
    window.addEventListener('keydown', noticeKey, { capture: true });
    window.addEventListener('pointermove', noticeMove, { capture: true });
    window.addEventListener('pointerdown', noticeClick, { capture: true });
    window.addEventListener('gamepaddisconnected', noticeLostGamepad);

    return {
        get controlDevice() {
            return controlDevice;
        },
        get isMouseInUse() {
            return isMouseInUse;
        },
        destroy() {
            stopListening?.();
            window.removeEventListener('keydown', noticeKey, { capture: true });
            window.removeEventListener('pointermove', noticeMove, { capture: true });
            window.removeEventListener('pointerdown', noticeClick, { capture: true });
            window.removeEventListener('gamepaddisconnected', noticeLostGamepad);
        },
    };

    function noticeGamepad(): void {
        controlDevice = 'gamepad';
        isMouseInUse = false;
    }

    function noticeKey(e: KeyboardEvent): void {
        // A key held down repeats, which would hide a mouse that the player is moving. A browser's own shortcut, such as Ctrl and a key, isn't playing the game
        if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
        controlDevice = 'keyboard';
        isMouseInUse = false;
    }

    function noticeMove(e: PointerEvent): void {
        // A browser can report a move as the page changes under a mouse that's still
        if (e.pointerType === 'mouse' && (e.movementX !== 0 || e.movementY !== 0)) isMouseInUse = true;
    }

    function noticeClick(e: PointerEvent): void {
        if (e.pointerType === 'mouse') isMouseInUse = true;
    }

    function noticeLostGamepad(): void {
        if (controlDevice !== 'gamepad') return;
        controlDevice = 'keyboard';
        onGamepadLost?.();
    }
}
