import { describe, expect, it } from 'vitest';
import { BLOCKED_INITIALS, INITIALS_CHARACTERS, INITIALS_LENGTH } from '../../highscores';
import { createInitialsViewModel, OK_CELL } from './initials-view-model';

const FIRST = INITIALS_CHARACTERS[0];
const SECOND = INITIALS_CHARACTERS[1];
const LAST = INITIALS_CHARACTERS[INITIALS_CHARACTERS.length - 1];

describe('InitialsViewModel', () => {
    it('starts on the first character in every cell, the cursor on the first, showing', () => {
        const vm = createInitialsViewModel();
        expect(vm.initials).toBe(FIRST.repeat(INITIALS_LENGTH));
        expect(vm.cursor).toBe(0);
        expect(vm.isCursorShown).toBe(true);
    });

    it('opens on remembered initials with the cursor on OK, so one fire sends them', () => {
        const vm = createInitialsViewModel();
        vm.open('TJG');
        expect(vm.initials).toBe('TJG');
        expect(vm.cursor).toBe(OK_CELL);
        expect(vm.fire()).toBe('send');
    });

    it('steps the cursor\'s letter through the characters, round, and not on OK', () => {
        const vm = createInitialsViewModel();
        vm.step(1);
        expect(vm.letterAt(0)).toBe(SECOND);
        vm.step(-1);
        vm.step(-1);
        expect(vm.letterAt(0)).toBe(LAST);
        vm.moveTo(OK_CELL);
        vm.step(1);
        expect(vm.initials).toBe(LAST + FIRST.repeat(INITIALS_LENGTH - 1));
    });

    it('moves on with fire, and sends from OK', () => {
        const vm = createInitialsViewModel();
        for (let i = 0; i < INITIALS_LENGTH; i++) expect(vm.fire()).toBeUndefined();
        expect(vm.cursor).toBe(OK_CELL);
        expect(vm.fire()).toBe('send');
    });

    it('keeps the cursor between the first cell and OK', () => {
        const vm = createInitialsViewModel();
        vm.moveTo(-1);
        expect(vm.cursor).toBe(0);
        vm.moveTo(OK_CELL + 1);
        expect(vm.cursor).toBe(OK_CELL);
    });

    it('will not send initials that cannot be, and says so until the next press', () => {
        const vm = createInitialsViewModel();
        const blocked = [...BLOCKED_INITIALS][0];
        for (const char of blocked) vm.type(char);
        expect(vm.fire()).toBeUndefined();
        expect(vm.isRejected).toBe(true);
        vm.moveTo(0);
        expect(vm.isRejected).toBe(false);
    });

    it('types a character into the cursor\'s cell and moves on, raising lowercase, and stops at OK', () => {
        const vm = createInitialsViewModel();
        expect(['t', 'J', '.'].map(vm.type)).toEqual([true, true, true]);
        expect(vm.initials).toBe('TJ.');
        expect(vm.cursor).toBe(OK_CELL);
        expect(vm.type('x')).toBe(false);
    });

    it('turns down a key that isn\'t a character initials can have', () => {
        const vm = createInitialsViewModel();
        for (const key of ['!', 'Tab', 'Shift', 'F5', 'é']) expect(vm.type(key), key).toBe(false);
    });

    it('goes back a cell, and skips when asked twice on the first', () => {
        const vm = createInitialsViewModel();
        vm.fire();
        expect(vm.goBack()).toBeUndefined();
        expect([vm.cursor, vm.isConfirmingSkip]).toEqual([0, false]);
        expect(vm.goBack()).toBeUndefined();
        expect(vm.isConfirmingSkip).toBe(true);
        expect(vm.goBack()).toBe('skip');
    });

    it('skips the second time it\'s asked to, and forgets the first after anything else', () => {
        const vm = createInitialsViewModel();
        expect(vm.skip()).toBeUndefined();
        expect(vm.isConfirmingSkip).toBe(true);
        vm.step(-1);
        expect(vm.isConfirmingSkip).toBe(false);
        vm.skip();
        expect(vm.skip()).toBe('skip');
    });

    it('blinks the cursor, and shows it at once after a press', () => {
        const vm = createInitialsViewModel();
        let hidden = false;
        for (let ms = 0; ms < 1000 && !hidden; ms += 50) {
            vm.update(50);
            hidden = !vm.isCursorShown;
        }
        expect(hidden).toBe(true);
        vm.step(-1);
        expect(vm.isCursorShown).toBe(true);
    });

    it('opens afresh, forgetting a pending skip', () => {
        const vm = createInitialsViewModel();
        vm.type('Z');
        vm.skip();
        vm.open(undefined);
        expect(vm.isConfirmingSkip).toBe(false);
        expect(vm.initials).toBe(FIRST.repeat(INITIALS_LENGTH));
        expect(vm.cursor).toBe(0);
    });
});
