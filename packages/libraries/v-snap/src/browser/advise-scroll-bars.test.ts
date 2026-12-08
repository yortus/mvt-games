import { describe, expect, it } from 'vitest';
import { adviseScrollBars } from './advise-scroll-bars';

describe('adviseScrollBars', () => {
    it("names the scroll bar setting when the form controls' images are the only ones that differ on a Mac", () => {
        expect(adviseScrollBars({ failed: ['controls', 'controls-dark'], isMac: true })).toContain('"Show scroll bars"');
        expect(adviseScrollBars({ failed: ['controls-dark'], isMac: true })).toContain('"Show scroll bars"');
    });

    it('leaves the advice to others when another image differs too, when every image passes, and on other systems', () => {
        expect(adviseScrollBars({ failed: ['boxes', 'controls'], isMac: true })).toBeUndefined();
        expect(adviseScrollBars({ failed: [], isMac: true })).toBeUndefined();
        expect(adviseScrollBars({ failed: ['controls', 'controls-dark'], isMac: false })).toBeUndefined();
    });
});
