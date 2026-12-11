// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { type FakeGamepad, installFakeGamepads, STANDARD_BUTTON, uninstallFakeGamepads } from './fake-gamepad';
import { createGamepads, type Gamepads } from './gamepads';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const TICK_MS = 16;

type Direction = 'up' | 'down' | 'left' | 'right';
const DIRECTIONS: readonly Direction[] = ['up', 'down', 'left', 'right'];

let pads: FakeGamepad[];
let hasFocus = true;

beforeEach(() => {
    hasFocus = true;
    vi.spyOn(document, 'hasFocus').mockImplementation(() => hasFocus);
    pads = installFakeGamepads(2);
});

afterEach(() => {
    uninstallFakeGamepads();
    vi.restoreAllMocks();
});

/** Creates the gamepads with one listener, and keeps what it reports. */
function setup(isActive: () => boolean = () => true) {
    const gamepads = createGamepads();
    const presses: string[] = [];
    const amounts: number[] = [];
    const held: string[] = [];
    const stop = gamepads.listen<Direction | 'fire'>({
        isActive,
        pressed: { start: () => presses.push('start') },
        repeating: { down: () => presses.push('down') },
        held: { 'up': 'up', 'down': 'down', 'left': 'left', 'right': 'right', 'a': 'fire', 'right-trigger': 'fire' },
        onHeldChanged: (isHeld) => held.push([...DIRECTIONS, 'fire' as const].filter(isHeld).join('+')),
        onXAmountChanged: (amount) => amounts.push(amount),
    });
    return { gamepads, presses, amounts, held, stop };
}

/** Pushes the first gamepad's stick `degrees` clockwise from up, `distance` of the way, and polls. */
function pushStick(gamepads: Gamepads, degrees: number, distance: number): void {
    const turn = degrees * Math.PI / 180;
    pads[0].leftStick = [Math.sin(turn) * distance, -Math.cos(turn) * distance];
    gamepads.poll(TICK_MS);
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe('createGamepads', () => {
    it('reports a press once, however long the button stays down', () => {
        const { gamepads, presses } = setup();
        pads[0].down = [STANDARD_BUTTON.start];
        for (let i = 0; i < 100; i++) gamepads.poll(TICK_MS);
        expect(presses).toEqual(['start']);
    });

    it('repeats a button held down, after a wait and then at a steady rate', () => {
        const { gamepads, presses } = setup();
        pads[0].down = [STANDARD_BUTTON.down];
        gamepads.poll(TICK_MS);
        gamepads.poll(TICK_MS);
        expect(presses).toHaveLength(1);
        for (let ms = 0; ms < 2000; ms += TICK_MS) gamepads.poll(TICK_MS);
        expect(presses.length).toBeGreaterThan(5);
        expect(presses.length).toBeLessThan(40);
    });

    it('keeps a hold while any of its buttons is down, on either gamepad', () => {
        const { gamepads, held } = setup();
        pads[0].down = [STANDARD_BUTTON.a];
        gamepads.poll(TICK_MS);
        pads[1].down = [STANDARD_BUTTON.rightTrigger];
        pads[0].down = [];
        gamepads.poll(TICK_MS);
        expect(held.at(-1)).toBe('fire');
        pads[1].down = [];
        gamepads.poll(TICK_MS);
        expect(held.at(-1)).toBe('');
    });

    it('holds one direction or two from the stick, by the eighth of a turn it is pushed into', () => {
        const { gamepads, held } = setup();
        const turned: (string | undefined)[] = [];
        for (let degrees = 0; degrees < 360; degrees += 45) {
            pushStick(gamepads, degrees, 1);
            turned.push(held.at(-1));
        }
        expect(turned).toEqual(['up', 'up+right', 'right', 'down+right', 'down', 'down+left', 'left', 'up+left']);
    });

    it('steers from either stick, and by whichever is pushed further', () => {
        const { gamepads, held, amounts } = setup();
        pads[0].rightStick = [1, 0];
        gamepads.poll(TICK_MS);
        expect([held.at(-1), amounts.at(-1)]).toEqual(['right', 1]);
        pads[0].leftStick = [-0.5, 0];
        gamepads.poll(TICK_MS);
        expect(amounts.at(-1)).toBe(1);
        pads[0].rightStick = [0, 0];
        gamepads.poll(TICK_MS);
        expect(held.at(-1)).toBe('left');
        expect(amounts.at(-1)).toBeLessThan(0);
    });

    it('leaves a stick alone that rests a little off its middle', () => {
        const { gamepads, held, amounts } = setup();
        pushStick(gamepads, 90, 0.15);
        expect([held, amounts]).toEqual([[], []]);
    });

    it('doesn\'t flicker while a stick shakes at the edge of a direction, or at the distance where it starts', () => {
        const { gamepads, held } = setup();
        for (let i = 0; i < 20; i++) pushStick(gamepads, 22.5 + (i % 2 === 0 ? -2 : 2), 1);
        expect(held).toHaveLength(1);
        for (let i = 0; i < 20; i++) pushStick(gamepads, 0, 0.35 + (i % 2 === 0 ? -0.02 : 0.02));
        expect(held.filter((directions) => directions === '')).toEqual([]);
    });

    it('holds left or right as far as the stick is pushed, and all the way from the d-pad', () => {
        const { gamepads, amounts } = setup();
        pushStick(gamepads, -90, 0.6);
        expect(amounts.at(-1)).toBeGreaterThan(-1);
        expect(amounts.at(-1)).toBeLessThan(0);
        pads[0].down = [STANDARD_BUTTON.left];
        gamepads.poll(TICK_MS);
        expect(amounts.at(-1)).toBe(-1);
    });

    it('releases everything as the gamepad disconnects, and as the window loses the focus', () => {
        const { gamepads, held, amounts } = setup();
        pads[0].down = [STANDARD_BUTTON.a];
        pushStick(gamepads, 90, 1);
        pads[0].isConnected = false;
        gamepads.poll(TICK_MS);
        expect([held.at(-1), amounts.at(-1)]).toEqual(['', 0]);

        pads[0].isConnected = true;
        gamepads.poll(TICK_MS);
        expect(held.at(-1)).toBe('right+fire');
        hasFocus = false;
        gamepads.poll(TICK_MS);
        expect([held.at(-1), amounts.at(-1)]).toEqual(['', 0]);
    });

    it('ignores a gamepad whose layout the browser doesn\'t have', () => {
        const { gamepads, presses, held } = setup();
        pads[0].mapping = '';
        pads[0].down = [STANDARD_BUTTON.start, STANDARD_BUTTON.a];
        gamepads.poll(TICK_MS);
        expect([presses, held]).toEqual([[], []]);
    });

    it('works where the browser doesn\'t offer gamepads', () => {
        uninstallFakeGamepads();
        const { gamepads, held } = setup();
        gamepads.poll(TICK_MS);
        expect(held).toEqual([]);
    });

    it('waits for a new press of a button that was pressed while it wasn\'t active, but follows the stick at once', () => {
        let isActive = false;
        const { gamepads, held } = setup(() => isActive);
        pads[0].down = [STANDARD_BUTTON.a];
        pushStick(gamepads, 0, 1);
        expect(held).toEqual([]);
        isActive = true;
        gamepads.poll(TICK_MS);
        expect(held).toEqual(['up']);
    });

    it('repeats only a button pressed while it was active, so a stick held as a menu opens doesn\'t run along it', () => {
        let isActive = false;
        const { gamepads, presses } = setup(() => isActive);
        pushStick(gamepads, 180, 1);
        isActive = true;
        for (let ms = 0; ms < 2000; ms += TICK_MS) gamepads.poll(TICK_MS);
        expect(presses).toEqual([]);
        pushStick(gamepads, 0, 0);
        pushStick(gamepads, 180, 1);
        expect(presses).toEqual(['down']);
    });

    it('releases a button that comes up while it isn\'t active', () => {
        let isActive = true;
        const { gamepads, held } = setup(() => isActive);
        pads[0].down = [STANDARD_BUTTON.a];
        gamepads.poll(TICK_MS);
        isActive = false;
        pads[0].down = [];
        gamepads.poll(TICK_MS);
        expect(held).toEqual(['fire', '']);
    });

    it('keeps a press that closes a menu from the game behind it', () => {
        let isMenuOpen = true;
        const gamepads = createGamepads();
        gamepads.listen({
            isActive: () => isMenuOpen,
            pressed: {
                a: () => {
                    isMenuOpen = false;
                },
            },
        });
        const fire = vi.fn();
        gamepads.listen({ isActive: () => !isMenuOpen, pressed: { a: fire } });
        pads[0].down = [STANDARD_BUTTON.a];
        gamepads.poll(TICK_MS);
        gamepads.poll(TICK_MS);
        expect(isMenuOpen).toBe(false);
        expect(fire).not.toHaveBeenCalled();
    });

    it('releases what is held as it stops, once the code running has finished, so it can stop during a frame', async () => {
        const { gamepads, held, stop } = setup();
        pads[0].down = [STANDARD_BUTTON.a];
        gamepads.poll(TICK_MS);
        stop();
        expect(held).toEqual(['fire']);
        await Promise.resolve();
        expect(held).toEqual(['fire', '']);
        gamepads.poll(TICK_MS);
        expect(held).toHaveLength(2);
    });
});
