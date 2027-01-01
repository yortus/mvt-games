// The sheets of the images that a run changed, end to end. The test makes a
// small project, and runs Vitest on it, then looks at what it printed and saved.
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { PNG } from 'pngjs';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createTemporaryProject, type TemporaryProject } from './temporary-project.ts';

/** The path of the sheet, as the run prints it. */
const SHEET = '.vitest/vsnap/changes/visual/sheet.png';

let project: TemporaryProject;

/** Returns how many of a sheet's pixels are of a colour. */
function countOnSheet(colour: readonly number[]): number {
    const { data } = PNG.sync.read(readFileSync(join(project.root, SHEET)));
    let count = 0;
    for (let i = 0; i < data.length; i += 4) if (colour.every((channel, c) => data[i + c] === channel)) count++;
    return count;
}

describe('the sheets of changed images', { timeout: 60_000 }, () => {
    beforeEach(() => {
        project = createTemporaryProject('changed-images');
    });
    afterEach(() => project.remove());

    it('show a change when its test fails and when -u accepts it, and are deleted by a run without changes', () => {
        project.writeTests('hud', { score: "() => draw('blue')", lives: "() => draw('blue')", level: 'draw' });
        project.trackReferences();
        expect(project.runTests()).not.toContain('Changed images');

        const showsChanges = (output: string): void => {
            // The largest change is first.
            expect(output).toMatch(/Changed images\n +a new size +visual-tests\/hud\.lives\.png\n +100 pixels +in 5,5,10,10 +visual-tests\/hud\.score\.png\n\n/);
            // Each image has its old picture and its new one, and the change that kept its size has a third.
            const [blue, green, red] = [[0, 0, 255], [0, 128, 0], [255, 0, 0]].map(countOnSheet);
            expect(red).toBeGreaterThan(0);
            expect([blue, green]).toEqual([2 * red, 2 * red]);
        };
        project.writeTests('hud', { score: "() => draw('green')", lives: "() => draw('green', 24)", level: 'draw' });
        showsChanges(project.runTests());
        const accepted = project.runTests(['-u']);
        showsChanges(accepted);
        // An agent may read only the end of the output.
        expect(accepted.trimEnd().endsWith(SHEET)).toBe(true);
        // The first test fails, then passes on a retry.
        const attempts = 'let attempts = 0;';
        project.writeTests('hud', { score: "() => draw(attempts++ === 0 ? 'red' : 'green')", lives: "() => draw('green', 24)", level: 'draw' }, attempts, '{ retry: 1 }');
        expect(project.runTests()).not.toContain('Changed images');
        expect(existsSync(join(project.root, SHEET))).toBe(false);
    });
});
