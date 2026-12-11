// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ControlTable } from './control-table';
import { type FakeGamepad, installFakeGamepads, STANDARD_BUTTON, uninstallFakeGamepads } from './fake-gamepad';
import { createGamepads } from './gamepads';
import { type ControlsListenOptions, listenToControls } from './listen-to-controls';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const CONTROLS = {
    skip: { keys: ['Tab', 'k'], buttons: ['a'] },
    down: { keys: ['ArrowDown'], buttons: ['down'] },
} satisfies ControlTable<string>;

type Control = keyof typeof CONTROLS;

/** Each device's way to press and release both controls. */
const DEVICES = ['keyboard', 'gamepad'] as const;
type Device = typeof DEVICES[number];
const KEYS: Readonly<Record<Control, string>> = { skip: 'Tab', down: 'ArrowDown' };
const BUTTONS: Readonly<Record<Control, number>> = { skip: STANDARD_BUTTON.a, down: STANDARD_BUTTON.down };

let pad: FakeGamepad;
let gamepads: ReturnType<typeof createGamepads>;
let stopListening = (): void => {};

beforeEach(() => {
    vi.spyOn(document, 'hasFocus').mockReturnValue(true);
    [pad] = installFakeGamepads();
    gamepads = createGamepads();
});

afterEach(() => {
    stopListening();
    uninstallFakeGamepads();
    vi.restoreAllMocks();
    document.body.replaceChildren();
});

/** Listens to both controls in every way, and keeps what is reported, in order. */
function setup(options: Partial<ControlsListenOptions<Control>> = {}): string[] {
    const reports: string[] = [];
    stopListening = listenToControls<Control>({
        controls: CONTROLS,
        gamepads,
        isActive: () => true,
        pressed: { skip: () => reports.push('skip pressed') },
        repeating: { down: () => reports.push('down') },
        held: { skip: (isHeld) => reports.push(isHeld ? 'skip held' : 'skip released') },
        ...options,
    });
    return reports;
}

function sendKey(kind: 'keydown' | 'keyup', key: string, init: KeyboardEventInit = {}): KeyboardEvent {
    const event = new KeyboardEvent(kind, { key, bubbles: true, cancelable: true, ...init });
    window.dispatchEvent(event);
    return event;
}

function press(device: Device, control: Control): void {
    if (device === 'keyboard') sendKey('keydown', KEYS[control]);
    else {
        pad.down = [BUTTONS[control]];
        gamepads.poll(16);
    }
}

/** Keeps `control`, already down, down for a second, which a key and a button both repeat in. */
function holdOn(device: Device, control: Control): void {
    if (device === 'keyboard') sendKey('keydown', KEYS[control], { repeat: true });
    else gamepads.poll(1000);
}

function release(device: Device, control: Control): void {
    if (device === 'keyboard') sendKey('keyup', KEYS[control]);
    else {
        pad.down = [];
        gamepads.poll(16);
    }
}

/** Opens a dialog over the page. */
function openDialog(): HTMLElement {
    const dialog = document.createElement('div');
    dialog.setAttribute('aria-modal', 'true');
    // The test page lays nothing out, so the dialog says that it shows
    dialog.getClientRects = () => [new DOMRect()] as unknown as DOMRectList;
    document.body.append(dialog);
    return dialog;
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe('listenToControls', () => {
    it.each(DEVICES)('reports a hold, then the press once, from the %s', (device) => {
        const reports = setup();
        press(device, 'skip');
        holdOn(device, 'skip');
        release(device, 'skip');
        expect(reports).toEqual(['skip held', 'skip pressed', 'skip released']);
    });

    it.each(DEVICES)('repeats a control only if it was pressed while active, from the %s', (device) => {
        let isActive = false;
        const reports = setup({ isActive: () => isActive });
        press(device, 'down');
        isActive = true;
        holdOn(device, 'down');
        expect(reports).toEqual([]);

        release(device, 'down');
        press(device, 'down');
        holdOn(device, 'down');
        expect(reports).toEqual(['down', 'down']);
    });

    it('keeps a control held while any of its keys or buttons is down', () => {
        const reports = setup({ pressed: {} });
        press('keyboard', 'skip');
        press('gamepad', 'skip');
        release('keyboard', 'skip');
        expect(reports).toEqual(['skip held']);
        release('gamepad', 'skip');
        expect(reports).toEqual(['skip held', 'skip released']);
    });

    it('leaves the keys to an open dialog, unless the controls are the page\'s own', () => {
        const reports = setup();
        openDialog();
        press('keyboard', 'down');
        expect(reports).toEqual([]);
        stopListening();

        const pageReports = setup({ isForPage: true });
        press('keyboard', 'down');
        expect(pageReports).toEqual(['down']);
    });

    it('leaves a key that the game has taken alone in the page\'s controls, though the page listened first', () => {
        const pageReports = setup({ isForPage: true });
        const stopPage = stopListening;
        const gameReports = setup();
        press('keyboard', 'down');
        stopPage();
        expect(gameReports).toEqual(['down']);
        expect(pageReports).toEqual([]);
    });
});
