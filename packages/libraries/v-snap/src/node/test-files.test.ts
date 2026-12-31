import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import { createLayout } from './layout.ts';
import { claimTestFiles, describeProblems, escapeGlob, findVisualTestFiles, forgetVsnapCalls } from './test-files.ts';

const dir = mkdtempSync(join(tmpdir(), 'visual-test-files-'));
afterAll(() => rmSync(dir, { recursive: true, force: true }));

/** Creates a project folder with these files in it, and returns its root. */
function createProject(name: string, files: Record<string, string>): string {
    const root = join(dir, name);
    for (const [path, text] of Object.entries(files)) {
        mkdirSync(dirname(join(root, path)), { recursive: true });
        writeFileSync(join(root, path), text);
    }
    return root;
}

describe('escapeGlob', () => {
    it('escapes the characters that globs give a meaning to, and leaves a plain path alone', () => {
        expect(escapeGlob('src/hud/hud-view.visual.test.tsx')).toBe('src/hud/hud-view.visual.test.tsx');
        expect(escapeGlob('src/routes/[slug]/(auth)/view.visual.test.tsx')).toBe('src/routes/\\[slug\\]/\\(auth\\)/view.visual.test.tsx');
        expect(escapeGlob('a/{b}/c*?!+@.ts')).toBe('a/\\{b\\}/c\\*\\?\\!\\+\\@.ts');
    });
});

describe('findVisualTestFiles', () => {
    it('finds the files that match the globs, whatever is in them', () => {
        const root = createProject('globs', {
            'src/b.visual.tsx': '',
            'src/a.visual.ts': 'declareAllTests();',
            'src/c.test.ts': '',
        });
        const files = findVisualTestFiles(createLayout({ root, include: ['src/**/*.visual.{ts,tsx}'] }));
        expect(files).toEqual({ files: ['src/a.visual.ts', 'src/b.visual.tsx'], problems: [] });
    });

    it('finds tests in visual-tests folders, by another glob', () => {
        const root = createProject('folders', {
            'src/hud/visual-tests/hud.test.ts': '',
            'src/hud/hud.test.ts': 'it(\'is a unit test\', () => {});',
        });
        const files = findVisualTestFiles(createLayout({ root, include: ['src/**/visual-tests/*.test.ts'] }));
        expect(files).toEqual({ files: ['src/hud/visual-tests/hud.test.ts'], problems: [] });
    });

    it('by default, finds the test files in visual-tests folders, but not their helpers, nor tests elsewhere', () => {
        const root = createProject('defaults', {
            'src/hud/visual-tests/hud-view.test.tsx': '',
            'src/hud/visual-tests/poses.ts': '',
            'src/hud/hud-view.test.ts': '',
        });
        expect(findVisualTestFiles(createLayout({ root }))).toEqual({ files: ['src/hud/visual-tests/hud-view.test.tsx'], problems: [] });
    });

    it('leaves out a test file with the same stem as another in its folder, whose images would mix with its own', () => {
        const root = createProject('stems', {
            'src/visual-tests/hud.test.ts': '',
            'src/visual-tests/hud.test.tsx': '',
        });
        const files = findVisualTestFiles(createLayout({ root }));
        expect(files.files).toEqual(['src/visual-tests/hud.test.ts']);
        expect(files.problems).toEqual([{ file: 'src/visual-tests/hud.test.tsx', problem: expect.stringMatching(/same stem as src\/visual-tests\/hud\.test\.ts/) }]);
        expect(describeProblems(files.problems)).toMatch(/^A file matches .* left it out:\n {2}src\/visual-tests\/hud\.test\.tsx has the same stem/);
    });

    it('ignores a folder that matches the globs, and installed packages', () => {
        const root = createProject('folders-matched', {
            'src/a.visual.tsx': '',
            'src/__references__/a.visual.tsx/A.png': '',
            'node_modules/lib/x.visual.tsx': '',
        });
        const files = findVisualTestFiles(createLayout({ root, include: ['**/*.visual.tsx'] }));
        expect(files).toEqual({ files: ['src/a.visual.tsx'], problems: [] });
    });

    it('leaves out the files that exclude matches', () => {
        const root = createProject('exclude', {
            'src/a.visual.ts': '',
            'src/fixtures/b.visual.ts': '',
        });
        const files = findVisualTestFiles(createLayout({ root, include: ['src/**/*.visual.ts'], exclude: ['src/fixtures/**'] }));
        expect(files).toEqual({ files: ['src/a.visual.ts'], problems: [] });
    });
});

describe('claimTestFiles', () => {
    const file = { key: '/work/src/visual-tests/hud.test.ts', file: '/work/src/visual-tests/hud.test.ts' };

    it('throws when two vsnap calls with different names claim one file', () => {
        forgetVsnapCalls();
        claimTestFiles('visual', [file]);
        claimTestFiles('visual', [file]);
        expect(() => claimTestFiles('ui', [file])).toThrow(/two vsnap calls, 'visual' and 'ui'/);
    });

    it('lets a call claim its files under a new name after Vitest restarts', () => {
        forgetVsnapCalls();
        claimTestFiles('visual', [file]);
        forgetVsnapCalls();
        expect(() => claimTestFiles('ui', [file])).not.toThrow();
        forgetVsnapCalls();
    });
});
