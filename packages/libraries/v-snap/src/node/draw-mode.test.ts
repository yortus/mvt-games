import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { findCallFor, type RecordedCall } from './draw-mode.ts';

const vitestRoot = resolve('/work/repo');

function findRoot(calls: readonly RecordedCall[], file: string): string | undefined {
    return findCallFor({ file: resolve(vitestRoot, file), vitestRoot, calls })?.root;
}

describe('findCallFor', () => {
    it('picks the nearest root that holds the file', () => {
        const calls = ['.', 'games/chess', 'games'].map((root) => ({ options: { root }, isPlugin: true }));
        expect(findRoot(calls, 'games/chess/src/board.tsx')).toBe(resolve(vitestRoot, 'games/chess'));
        expect(findRoot(calls, 'tools/board.tsx')).toBe(vitestRoot);
    });

    it("doesn't take a folder for one whose name starts the same", () => {
        expect(findRoot([{ options: { root: 'games/chess' }, isPlugin: true }], 'games/chess-puzzles/board.tsx')).toBeUndefined();
    });

    it("finds a root from Vitest's root for the plugin, and from the current folder for vsnapProjects()", () => {
        expect(findRoot([{ options: {}, isPlugin: true }], 'board.tsx')).toBe(vitestRoot);
        expect(findRoot([{ options: {}, isPlugin: false }], 'board.tsx')).toBeUndefined();
    });
});
