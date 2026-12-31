/**
 * Works on one standalone game, from the game's own folder. The scripts in a
 * game's `package.json` call it. That way `npm run build` and `npm test` work
 * there as they do in any package.
 *
 *     "scripts": {
 *         "dev": "node ../game-kit/scripts/game.ts dev",
 *         "build": "node ../game-kit/scripts/game.ts build",
 *         "typecheck": "node ../game-kit/scripts/game.ts typecheck",
 *         "lint": "node ../game-kit/scripts/game.ts lint",
 *         "lint:fix": "node ../game-kit/scripts/game.ts lint --fix",
 *         "test": "node ../game-kit/scripts/game.ts test",
 *         "test:unit": "node ../game-kit/scripts/game.ts test:unit",
 *         "test:visual": "node ../game-kit/scripts/game.ts test:visual",
 *         "test:visual:update": "node ../game-kit/scripts/game.ts test:visual -u",
 *         "check": "node ../game-kit/scripts/game.ts check",
 *         "pin": "node ../game-kit/scripts/game.ts pin",
 *         "deploy": "node ../game-kit/scripts/game.ts deploy"
 *     }
 *
 * A game isn't an npm workspace, and doesn't have a `node_modules` of its
 * own. So each command runs this repo's own tool, from this repo's root, on
 * the game's folder alone. The game is the one whose folder the command runs
 * in, which is where npm runs a package's scripts.
 *
 *     dev            Serves the game alone. Accepts `--https` and `--port <port>`
 *     build          Type-checks the game, and builds it into its `dist/`
 *     typecheck      Type-checks the game
 *     lint           Lints the game. Accepts ESLint's flags, such as `--fix`
 *     test           Runs all the game's tests, which are its unit, slow and visual tests
 *     test:unit      Runs its unit tests, which don't need a browser
 *     test:visual    Runs its visual tests. `-u` writes changed images as references
 *     check          Runs what the game's CI runs, which is lint, the type-check and the tests
 *     pin            Moves the game's pin to this checkout's commit
 *     deploy         Starts the game's deploy workflow on GitHub, and follows it
 *
 * The test commands accept Vitest's flags. They also accept test files to
 * run in place of them all, as paths from the game's folder, such as
 * `npm test -- src/models/game-model.test.ts`.
 *
 * The game's workflows name a branch or a commit of this repo in their
 * `uses:` lines, such as `@main`, and the game's CI and deploys build against
 * it. These commands build against your checkout instead. So a game that uses
 * something new in the game kit can pass here and fail in CI, until GitHub
 * has that change where the workflows look. The commands that check the game
 * say when the two differ. A commit in those lines is a pin, which `pin`
 * moves to your checkout's commit.
 */

import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { basename, join, relative, resolve } from 'node:path';
import process from 'node:process';
import { setTimeout as wait } from 'node:timers/promises';
import { findGameDir, GAMES_DIR } from './find-game-dirs.ts';

const REPO_ROOT = resolve(GAMES_DIR, '..', '..');
const SCRIPTS = import.meta.dirname;
/** This repo's own tools, in its root `node_modules`, where the game finds its packages too. */
const TSC = join(REPO_ROOT, 'node_modules', 'typescript', 'bin', 'tsc');
const ESLINT = join(REPO_ROOT, 'node_modules', 'eslint', 'bin', 'eslint.js');
const VITEST = join(REPO_ROOT, 'node_modules', 'vitest', 'vitest.mjs');
/**
 * A `uses:` line that calls one of this repo's two reusable workflows for a
 * game, up to its ref, and then the ref. That's a branch, such as `main`, or
 * a commit.
 */
const WORKFLOW_CALL = /(uses:\s*[\w.-]+\/[\w.-]+\/\.github\/workflows\/(?:proprietary-game-ci|deploy-proprietary-game)\.yml@)([\w./-]+)/g;
/**
 * The folders that a game doesn't build on, which are the sites and the
 * notes. A commit that changes only these can't change how a game builds, so
 * CI isn't behind for lacking it.
 */
const NOT_BUILT_ON = [':(exclude)packages/sites', ':(exclude)notes'];
/** What the report on CI says about changes to this repo that aren't committed. A branch or a commit on GitHub can't hold them. */
const UNCOMMITTED = 'your checkout of mvt-games has changes that aren\'t committed, in what a game builds on. These commands build against them, and CI won\'t have them.';
const USAGE = 'Usage, in a game\'s package.json: node ../game-kit/scripts/game.ts <command>\n'
    + 'Commands: dev, build, typecheck, lint, test, test:unit, test:visual, check, pin, deploy';

const [command, ...args] = process.argv.slice(2);
let gameDir: string;
let id: string;
try {
    gameDir = findOwnGameDir();
    id = basename(gameDir);
    if (command === 'dev') runScript('serve-game.ts', id, ...args);
    else if (command === 'build') buildGame();
    else if (command === 'typecheck') checkTypes();
    else if (command === 'lint') lintGame();
    else if (command === 'test') testGame([]);
    else if (command === 'test:unit') testGame(['-p', 'unit', '-p', 'unit-isolated']);
    else if (command === 'test:visual') testVisuals();
    else if (command === 'check') checkGame();
    else if (command === 'pin') movePin();
    else if (command === 'deploy') await deployGame();
    else throw new Error(USAGE);
}
catch (error) {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
}

// ---------------------------------------------------------------------------
// Commands
// ---------------------------------------------------------------------------

function buildGame(): void {
    const status = runScript('build-game.ts', id);
    reportWhatCIBuilds();
    process.exitCode = status;
}

function checkTypes(): void {
    const status = runTool(TSC, '-p', gameDir);
    reportWhatCIBuilds();
    process.exitCode = status;
}

function lintGame(): void {
    process.exitCode = runTool(ESLINT, gamePath(), ...args);
}

/** Runs the game's tests in the projects that `projects` picks, or in them all. */
function testGame(projects: string[]): void {
    const status = runVitest(projects, [`${gamePath()}/`]);
    reportWhatCIBuilds();
    process.exitCode = status;
}

/**
 * Runs the game's visual tests. They are picked by their folders, since
 * every visual test file is in a `visual-tests` folder, and a visual test
 * project can't be picked by its name.
 */
function testVisuals(): void {
    const folders = findVisualTestFolders(gameDir).map((folder) => `${toRepoPath(folder)}/`);
    if (folders.length === 0) {
        console.log(`${id} doesn't have visual tests yet. A visual test goes in a folder called visual-tests.`);
        return;
    }
    const status = runVitest([], folders);
    reportWhatCIBuilds();
    process.exitCode = status;
}

/** What the game's CI runs, in its order, stopping at the first that fails. */
function checkGame(): void {
    const steps: [name: string, run: () => number][] = [
        ['Lint', () => runTool(ESLINT, gamePath())],
        ['Type-check', () => runTool(TSC, '-p', gameDir)],
        ['Tests', () => runTool(VITEST, 'run', `${gamePath()}/`)],
    ];
    let status = 0;
    for (const [name, run] of steps) {
        console.log(`\n${name}`);
        status = run();
        if (status !== 0) {
            console.error(`\n${name} failed, so the checks stopped there.`);
            break;
        }
    }
    if (status === 0) console.log(`\n${id} passes its checks against your checkout.`);
    reportWhatCIBuilds({ isSaidWhenFine: true });
    process.exitCode = status;
}

/**
 * Pins the game's workflows to this checkout's commit: it rewrites the ref
 * in each `uses:` line that calls one of this repo's workflows, whether it
 * names a commit or a branch. The commit must be on GitHub, where the game's
 * workflows look for it. To follow a branch again, write the branch back.
 */
function movePin(): void {
    const files = findGameWorkflows();
    if (files.length === 0) {
        throw new Error(`No workflow in ${gamePath()}/.github/workflows/ calls one of this repo's workflows for a game, so the game doesn't have a workflow to pin.`);
    }
    const head = git(REPO_ROOT, 'rev-parse', 'HEAD');
    const branches = git(REPO_ROOT, 'branch', '--remotes', '--contains', head).split('\n').map((line) => line.trim()).filter((line) => line !== '' && !line.includes('->'));
    if (branches.length === 0) {
        throw new Error(`This checkout's commit, ${shorten(head)}, isn't on GitHub yet, and a game's workflows can only build against a commit that is. Push mvt-games, then run this again.`);
    }
    const moved: string[] = [];
    for (const file of files) {
        if (file.refs.every((ref) => ref === head)) continue;
        writeFileSync(file.path, file.text.replace(WORKFLOW_CALL, (_whole, start: string) => start + head));
        moved.push(relative(gameDir, file.path).replaceAll('\\', '/'));
    }
    if (moved.length === 0) {
        console.log(`The game's workflows are pinned to this checkout's commit already, ${shorten(head)}.`);
    }
    else {
        const old = [...new Set(files.flatMap((file) => file.refs))].filter((ref) => ref !== head).map(describeRef).join(' and ');
        console.log(`Moved the game's workflows from ${old} to ${shorten(head)}, in ${moved.join(' and ')}. GitHub has that commit on ${branches.join(' and ')}.`);
        console.log('Commit and push the change in the game\'s repo, and its CI builds against that commit.');
    }
    if (hasUncommittedChanges()) console.log(`\nNote: ${UNCOMMITTED}`);
}

/**
 * Starts the game's deploy workflow on GitHub, and follows the run to its
 * end. A deploy builds the game's default branch as GitHub has it, so this
 * first checks that it's the commit you have here.
 */
async function deployGame(): Promise<void> {
    const workflow = findGameWorkflows().find((file) => file.text.includes('deploy-proprietary-game.yml@'));
    if (workflow === undefined) {
        throw new Error(`No workflow in ${gamePath()}/.github/workflows/ calls deploy-proprietary-game.yml, so the game doesn't have a deploy to start.`);
    }
    const file = basename(workflow.path);
    git(gameDir, 'fetch', '--quiet', 'origin');
    // The game repo's default branch, such as `main`, which is the one that may deploy to Pages
    const branch = git(gameDir, 'rev-parse', '--abbrev-ref', 'origin/HEAD').replace(/^origin\//, '');
    const pushed = git(gameDir, 'rev-parse', `origin/${branch}`);
    const head = git(gameDir, 'rev-parse', 'HEAD');
    if (pushed !== head) {
        throw new Error(`A deploy builds ${branch} as GitHub has it, which is at ${shorten(pushed)} (${git(gameDir, 'log', '-1', '--format=%s', pushed)}). `
            + `Your checkout of the game is at ${shorten(head)}. Push it to ${branch} first, so that you deploy what you have here.`);
    }
    if (git(gameDir, 'status', '--porcelain') !== '') console.log('Note: the game has changes that aren\'t committed, which this deploy won\'t have.');
    console.log(`Deploying ${id} from ${branch}, at ${shorten(head)} (${git(gameDir, 'log', '-1', '--format=%s', head)})`);
    const startedAt = Date.now();
    gh('workflow', 'run', file, '--ref', branch);
    // GitHub takes a moment to list the run it was asked for
    for (let attempt = 0; attempt < 10; attempt++) {
        await wait(2000);
        const runs = JSON.parse(gh('run', 'list', '--workflow', file, '--event', 'workflow_dispatch', '--limit', '1', '--json', 'databaseId,createdAt,url')) as { databaseId: number; createdAt: string; url: string }[];
        const run = runs.find((each) => Date.parse(each.createdAt) >= startedAt - 60_000);
        if (run === undefined) continue;
        console.log(run.url);
        const result = spawnSync('gh', ['run', 'watch', String(run.databaseId), '--exit-status'], { cwd: gameDir, stdio: 'inherit' });
        process.exitCode = result.status ?? 1;
        return;
    }
    console.log(`The deploy was started, but GitHub hasn't listed its run yet. Look for it in the game repo's Actions tab, or with \`gh run list --workflow ${file}\`.`);
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** A workflow file in the game's repo that calls one of this repo's workflows, and the ref in each such call. */
interface GameWorkflow {
    readonly path: string;
    readonly text: string;
    readonly refs: string[];
}

/**
 * The folder of the game this command runs in: the one npm runs a package's
 * scripts in. It throws if that isn't a game's folder.
 */
function findOwnGameDir(): string {
    const cwd = process.cwd();
    if (!isSamePath(resolve(cwd, '..'), GAMES_DIR)) {
        throw new Error(`${cwd} isn't a game's folder. This script runs from a game's own folder, in packages/games/, through the scripts in its package.json.\n${USAGE}`);
    }
    return findGameDir(basename(cwd));
}

/** The game's folder as a path from this repo's root, with forward slashes, as the tools take it. */
function gamePath(): string {
    return toRepoPath(gameDir);
}

function toRepoPath(path: string): string {
    return relative(REPO_ROOT, path).replaceAll('\\', '/');
}

/**
 * Runs Vitest from this repo's root, on `files` unless the command names
 * test files of its own. You name a file as a path from the game's folder.
 * Vitest matches a path from the root, so that's what it's passed. The files
 * go before the flags, since `-u` reads what follows it as its value, and a
 * path lost that way would run, and update, every test in this repo.
 */
function runVitest(flags: string[], files: string[]): number {
    const isFile = (arg: string): boolean => !arg.startsWith('-') && existsSync(resolve(gameDir, arg));
    const own = args.filter(isFile).map((arg) => toRepoPath(resolve(gameDir, arg)));
    const rest = args.filter((arg) => !isFile(arg));
    return runTool(VITEST, 'run', ...(own.length > 0 ? own : files), ...flags, ...rest);
}

/** Every folder called `visual-tests` in `dir`, at any depth. */
function findVisualTestFolders(dir: string): string[] {
    const folders: string[] = [];
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
        if (!entry.isDirectory() || entry.name.startsWith('.') || entry.name === 'node_modules' || entry.name === 'dist') continue;
        const path = join(dir, entry.name);
        if (entry.name === 'visual-tests') folders.push(path);
        else folders.push(...findVisualTestFolders(path));
    }
    return folders;
}

/** The game's workflow files that call one of this repo's workflows for a game. */
function findGameWorkflows(): GameWorkflow[] {
    const folder = join(gameDir, '.github', 'workflows');
    if (!existsSync(folder)) return [];
    return readdirSync(folder)
        .filter((name) => /\.ya?ml$/.test(name))
        .map((name) => {
            const path = join(folder, name);
            const text = readFileSync(path, 'utf8');
            return { path, text, refs: [...text.matchAll(WORKFLOW_CALL)].map((match) => match[2]) };
        })
        .filter((file) => file.refs.length > 0);
}

/**
 * Says how what the game's CI builds against compares with this checkout,
 * when the difference could make CI's result differ from the one here. With
 * `isSaidWhenFine`, it also says when the two match.
 */
function reportWhatCIBuilds(options: { isSaidWhenFine?: boolean } = {}): void {
    const refs = [...new Set(findGameWorkflows().flatMap((file) => file.refs))];
    // A game without workflows of this kind doesn't have a CI to compare
    if (refs.length === 0) return;
    const head = git(REPO_ROOT, 'rev-parse', 'HEAD');
    const notes: string[] = [];
    if (refs.length > 1) notes.push(`The game's workflows build against different versions of mvt-games: ${refs.map(describeRef).join(' and ')}.`);
    for (const ref of refs) {
        const note = isCommit(ref) ? comparePin(ref, head) : compareBranch(ref, head);
        if (note !== undefined) notes.push(note);
    }
    // Said only by `check`, the last thing run before a push. While you work on the kit and a game together, it's always so
    if (options.isSaidWhenFine === true && hasUncommittedChanges()) notes.push(UNCOMMITTED.replace(/^y/, 'Y'));
    if (notes.length > 0) console.warn(`\nWhat CI builds against: ${notes.join('\n')}`);
    else if (options.isSaidWhenFine === true) console.log(`CI builds against mvt-games ${describeRef(refs[0])}, which matches your checkout in what a game builds on.`);
}

/** What to say about a pin, `pin`, when it could make CI's result differ from this checkout's, at `head`. */
function comparePin(pin: string, head: string): string | undefined {
    if (pin === head) return undefined;
    if (!hasCommit(pin)) return `CI builds this game against mvt-games ${shorten(pin)}, a commit your checkout doesn't have. Fetch mvt-games to compare them.`;
    if (!isAncestor(pin, head)) {
        return `CI builds this game against mvt-games ${shorten(pin)}, which your checkout, at ${shorten(head)}, doesn't include. `
            + 'So CI has changes that these commands didn\'t run against. Bring your checkout up to date, or pin the game to its commit with `npm run pin`.';
    }
    const count = countCommits(`${pin}..${head}`);
    if (count === 0) return undefined;
    return `CI builds this game against mvt-games ${shorten(pin)}. Your checkout is ${describeCount(count)} on from it in what a game builds on, `
        + 'so the game can pass here and fail in CI. `npm run pin` moves the pin to your checkout\'s commit.';
}

/**
 * What to say about a branch that CI follows, `branch`, when it could make
 * CI's result differ from this checkout's, at `head`. It compares the branch
 * as git last fetched it, since fetching on every run would be slow.
 */
function compareBranch(branch: string, head: string): string | undefined {
    const tracked = `origin/${branch}`;
    if (!hasCommit(tracked)) return `CI builds this game against mvt-games' ${branch}, which your checkout doesn't track. Fetch mvt-games to compare them.`;
    const ahead = countCommits(`${tracked}..${head}`);
    if (ahead > 0) {
        return `CI builds this game against mvt-games' ${branch} on GitHub, which lacks ${describeCount(ahead)} of your checkout's, in what a game builds on. `
            + `So the game can pass here and fail in CI. Push them to ${branch} before you push the game.`;
    }
    const behind = countCommits(`${head}..${tracked}`);
    if (behind > 0) {
        return `CI builds this game against mvt-games' ${branch} on GitHub, which has ${describeCount(behind)} that your checkout lacks, in what a game builds on. `
            + 'Bring your checkout up to date, so that these commands check the game against them too.';
    }
    return undefined;
}

/** How many commits the range `range` holds that change what a game builds on. */
function countCommits(range: string): number {
    return Number(git(REPO_ROOT, 'rev-list', '--count', range, '--', '.', ...NOT_BUILT_ON));
}

function describeCount(count: number): string {
    return count === 1 ? '1 commit' : `${count} commits`;
}

/** A ref as a message names it: a commit by its short id, a branch by its name. */
function describeRef(ref: string): string {
    return isCommit(ref) ? shorten(ref) : ref;
}

/** Whether a ref in a `uses:` line is a commit's full id, rather than a branch's name. */
function isCommit(ref: string): boolean {
    return /^[0-9a-f]{40}$/.test(ref);
}

/** Whether this repo's checkout has changes that aren't committed, in what a game builds on. */
function hasUncommittedChanges(): boolean {
    return git(REPO_ROOT, 'status', '--porcelain', '--', '.', ...NOT_BUILT_ON) !== '';
}

function hasCommit(commit: string): boolean {
    return succeeds(() => git(REPO_ROOT, 'cat-file', '-e', `${commit}^{commit}`));
}

function isAncestor(ancestor: string, commit: string): boolean {
    return succeeds(() => git(REPO_ROOT, 'merge-base', '--is-ancestor', ancestor, commit));
}

function succeeds(run: () => void): boolean {
    try {
        run();
        return true;
    }
    catch {
        return false;
    }
}

/** The first seven characters of a commit's id, which is how git shows one. */
function shorten(commit: string): string {
    return commit.slice(0, 7);
}

/** Two paths name the same folder. Windows ignores case. */
function isSamePath(a: string, b: string): boolean {
    const normalize = (path: string): string => (process.platform === 'win32' ? resolve(path).toLowerCase() : resolve(path));
    return normalize(a) === normalize(b);
}

/** Runs one of the kit's scripts, from this repo's root, and returns its exit code. */
function runScript(name: string, ...scriptArgs: string[]): number {
    return runTool(join(SCRIPTS, name), ...scriptArgs);
}

/** Runs a tool's script in Node, from this repo's root, showing what it prints, and returns its exit code. */
function runTool(script: string, ...toolArgs: string[]): number {
    const result = spawnSync(process.execPath, [script, ...toolArgs], { cwd: REPO_ROOT, stdio: 'inherit' });
    return result.status ?? 1;
}

/** Runs git in `cwd`, and returns what it printed. Throws if it fails. */
function git(cwd: string, ...gitArgs: string[]): string {
    return execFileSync('git', gitArgs, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
}

/** Runs GitHub's CLI in the game's folder, and returns what it printed. Throws if it fails, or isn't installed. */
function gh(...ghArgs: string[]): string {
    try {
        return execFileSync('gh', ghArgs, { cwd: gameDir, encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] }).trim();
    }
    catch (error) {
        if (error instanceof Error && 'code' in error && error.code === 'ENOENT') {
            throw new Error('A deploy is started with GitHub\'s CLI, gh, which isn\'t installed. Get it from https://cli.github.com, or start the deploy from the game repo\'s Actions tab.', { cause: error });
        }
        throw error;
    }
}
