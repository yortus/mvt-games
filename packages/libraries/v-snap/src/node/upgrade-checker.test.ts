import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { BROWSER_FILE_NAME } from './project-browser.ts';
import { createUpgradeChecker } from './upgrade-checker.ts';

let parent = '';
let repo = '';

/** The environment for git, without the settings of a hook that started this run. */
const ENV = Object.fromEntries(Object.entries(process.env).filter(([key]) => !key.startsWith('GIT_')));

function git(...args: string[]): void {
    execFileSync('git', ['-c', 'user.name=Test', '-c', 'user.email=test@example.com', '-c', 'commit.gpgsign=false', ...args], { cwd: repo, env: ENV, stdio: 'ignore' });
}

/** Writes some files of the repository, and commits them. */
function commit(files: Readonly<Record<string, string>>): void {
    for (const [name, content] of Object.entries(files)) writeFileSync(join(repo, name), content);
    git('add', '.');
    git('commit', '--quiet', '-m', 'A commit');
}

/** Returns what a new checker says of some references in a folder. */
function check(names: readonly string[], root = repo, configDir = root): string[] {
    const checker = createUpgradeChecker({ browserFile: join(root, BROWSER_FILE_NAME), configDir });
    return names.map((name) => checker(join(root, name)));
}

describe('createUpgradeChecker', () => {
    beforeAll(() => {
        parent = mkdtempSync(join(tmpdir(), 'vsnap-checker-'));
        repo = join(parent, 'repo');
        mkdirSync(repo);
        git('init', '--quiet', '--initial-branch=main');
        commit({ [BROWSER_FILE_NAME]: 'old', 'same.png': 'old', 'edited.png': 'old' });
        git('checkout', '--quiet', '-b', 'branch');
        commit({ 'edited.png': 'edited', 'added.png': 'added' });
        git('checkout', '--quiet', 'main');
        commit({ [BROWSER_FILE_NAME]: 'new' });
        commit({ 'code.ts': 'later work' });
        git('merge', '--quiet', '--no-edit', 'branch');
    }, 30_000);
    afterAll(() => rmSync(parent, { recursive: true, force: true }));

    it('tells the references that an older branch brought from those that the upgrade checked', () => {
        writeFileSync(join(repo, 'untracked.png'), 'from a stash');
        expect(check(['same.png', 'edited.png', 'added.png', 'untracked.png'])).toEqual(['checked', 'unchecked', 'unchecked', 'unchecked']);
    });

    it("can't tell in a clone that leaves out the history", () => {
        const clone = join(parent, 'clone');
        git('clone', '--quiet', '--depth=1', pathToFileURL(repo).href, clone);
        expect(check(['same.png', 'added.png'], clone)).toEqual(['unknown', 'unknown']);
    });

    it("can't tell if projects of other configs may share the browser file", () => {
        expect(check(['same.png'], repo, join(repo, 'packages', 'hud'))).toEqual(['unknown']);
    });

    it("can't tell until the upgrade is committed", () => {
        writeFileSync(join(repo, BROWSER_FILE_NAME), 'newer');
        expect(check(['same.png'])).toEqual(['unknown']);
        git('checkout', '--quiet', '--', BROWSER_FILE_NAME);
        expect(check(['same.png'])).toEqual(['checked']);
    });

    it('says so if the project has no git repository', () => {
        expect(check(['same.png'], parent)).toEqual(['no-git']);
    });
});
