import { describe, expect, it } from 'vitest';
import { findDrivingSide } from './driving-side';

describe('findDrivingSide', () => {
    it('drives on the side of the first country the languages name, and on the left if they name none', () => {
        expect(findDrivingSide(['en-AU', 'en'])).toBe('left');
        expect(findDrivingSide(['en', 'en-US'])).toBe('right');
        expect(findDrivingSide(['ja-JP'])).toBe('left');
        expect(findDrivingSide(['es-419', 'fr'])).toBe('left');
        expect(findDrivingSide(['not a language', 'de-DE'])).toBe('right');
        expect(findDrivingSide([])).toBe('left');
    });
});
