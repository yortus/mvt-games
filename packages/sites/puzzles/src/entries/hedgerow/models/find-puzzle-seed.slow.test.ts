import { describe, expect, it } from 'vitest';
import { PUZZLE_LEVELS, toDayNumber } from '../../../shared';
import { findPuzzleSeed } from './find-puzzle-seed';
import { LEVEL_SETTINGS } from './levels';
import { FIRST_DAY } from './model-constants';
import { createHedgerowPuzzle } from './hedgerow-puzzle';
import { describePuzzle } from './puzzle-save';

describe('findPuzzleSeed', { timeout: 30_000 }, () => {
    // Every player gets the same puzzle on the same day. These pin two days' puzzles, so that a change to how puzzles
    // are made can't change every day's puzzle without anyone noticing. An Expert puzzle's description is 625
    // characters long, so each is pinned by a short fingerprint of it. Making an Expert puzzle takes about half a
    // second, too slow to run on every save.
    it('gives the same puzzles for the same days, for good', () => {
        const days = { 'the first day': FIRST_DAY, '30 October 2026': toDayNumber({ year: 2026, month: 10, day: 30 }) };
        const puzzles: Record<string, string> = {};
        for (const [name, day] of Object.entries(days)) {
            for (const level of PUZZLE_LEVELS) {
                const description = describePuzzle(createHedgerowPuzzle({ seed: findPuzzleSeed(day, level), settings: LEVEL_SETTINGS[level] }));
                puzzles[`${name}, ${level}`] = `${description.slice(0, description.indexOf(' '))} ${fingerprint(description)}`;
            }
        }
        expect(puzzles).toMatchInlineSnapshot(`
          {
            "30 October 2026, easy": "7x7 aba29e3b",
            "30 October 2026, expert": "12x10 30464f89",
            "30 October 2026, hard": "10x10 82ae4f27",
            "30 October 2026, medium": "8x8 5e23e4a3",
            "the first day, easy": "7x7 5c772897",
            "the first day, expert": "12x10 07ac3652",
            "the first day, hard": "10x10 60b691ab",
            "the first day, medium": "8x8 74a46091",
          }
        `);
    });
});

/** A short fingerprint of `text`, as 8 hex digits, with the FNV-1a hash. */
function fingerprint(text: string): string {
    let hash = 0x811c9dc5;
    for (let i = 0; i < text.length; i++) hash = Math.imul(hash ^ text.charCodeAt(i), 0x01000193) >>> 0;
    return hash.toString(16).padStart(8, '0');
}
