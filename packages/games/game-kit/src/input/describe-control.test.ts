import { expect, it } from 'vitest';
import { describeControl } from './describe-control';

it('names a control by its button for a gamepad, and by its key for anything else', () => {
    expect(describeControl('primary', 'gamepad')).toBe('A');
    expect(describeControl('primary')).toBe('Space');
    expect(describeControl('primary', 'touch')).toBe('Space');
});
