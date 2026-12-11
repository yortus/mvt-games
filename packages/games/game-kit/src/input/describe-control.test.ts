import { expect, it } from 'vitest';
import { describeControl } from './describe-control';

it('names a control by its button for a gamepad, and by its key for the keyboard', () => {
    expect(describeControl('primary', 'gamepad')).toBe('A');
    expect(describeControl('primary')).toBe('Space');
    expect(describeControl({ keys: ['Tab'], buttons: ['y'] }, 'gamepad')).toBe('Y');
});

it('names a control that one device leaves out by the other\'s', () => {
    expect(describeControl({ keys: ['m'], buttons: [] }, 'gamepad')).toBe('M');
    expect(describeControl({ keys: [], buttons: ['start'] }, 'keyboard')).toBe('Start');
});
