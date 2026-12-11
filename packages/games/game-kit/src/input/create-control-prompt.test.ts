// @vitest-environment happy-dom
import { afterEach, expect, it, vi } from 'vitest';
import { createControlPrompt } from './create-control-prompt';
import type { ControlDevice } from './devices-in-use';

afterEach(() => vi.unstubAllGlobals());

it('names what the player is using as they change, and on a touch screen, a button only once a gamepad is used', () => {
    const controls: { deviceInUse: ControlDevice } = { deviceInUse: 'keyboard' };
    const options = { controls, control: 'restart', text: (name: string) => `Press ${name}`, touchText: 'Tap' } as const;
    const onDesktop = createControlPrompt(options);
    vi.stubGlobal('navigator', { maxTouchPoints: 5 });
    const onTouch = createControlPrompt(options);
    expect([onDesktop(), onTouch()]).toEqual(['Press Enter', 'Tap']);
    controls.deviceInUse = 'gamepad';
    expect([onDesktop(), onTouch()]).toEqual(['Press Back', 'Press Back']);
});
