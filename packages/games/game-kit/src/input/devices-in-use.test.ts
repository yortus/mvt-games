// @vitest-environment happy-dom
import { afterEach, expect, it, vi } from 'vitest';
import { createDevicesInUse, type DevicesInUse } from './devices-in-use';
import { installFakeGamepads, STANDARD_BUTTON, uninstallFakeGamepads } from './fake-gamepad';
import { createGamepads } from './gamepads';

let devices: DevicesInUse | undefined;

afterEach(() => {
    devices?.destroy();
    devices = undefined;
    uninstallFakeGamepads();
    vi.restoreAllMocks();
});

it('follows any button and any key, and goes back to the keyboard as a gamepad in use disconnects', () => {
    vi.spyOn(document, 'hasFocus').mockReturnValue(true);
    const [pad] = installFakeGamepads();
    const gamepads = createGamepads();
    const onGamepadLost = vi.fn();
    const created = createDevicesInUse({ gamepads, onGamepadLost });
    devices = created;
    const pressStart = (): void => {
        pad.down = [STANDARD_BUTTON.start];
        gamepads.poll(16);
        pad.down = [];
        gamepads.poll(16);
    };
    const disconnect = (): void => {
        window.dispatchEvent(new Event('gamepaddisconnected'));
    };

    pressStart();
    expect(created.controlDevice).toBe('gamepad');
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'q' }));
    expect(created.controlDevice).toBe('keyboard');
    // The player is on the keyboard, so losing the gamepad doesn't matter to them
    disconnect();
    expect(onGamepadLost).not.toHaveBeenCalled();

    pressStart();
    disconnect();
    expect(onGamepadLost).toHaveBeenCalledTimes(1);
    expect(created.controlDevice).toBe('keyboard');
});
