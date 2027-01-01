/**
 * v-snap's Vitest project, which runs beside a project's unit tests. The
 * `vsnap()` plugin adds it to a run (see plugin.ts), and
 * `vsnapProjects(options)` returns it, for a config that lists its projects
 * itself. Either way, it brings v-snap's reporter with it.
 *
 * Every test file runs in one page, one at a time. The project's options for
 * its views are in a `vsnap.config.ts` in the root, which runs in the test
 * page, before the tests.
 *
 * The project is named `visual` by default. Its files are found when the
 * config loads. So in watch mode, v-snap restarts Vitest when a visual test
 * file is added or deleted.
 *
 * The tests run in Playwright's headless shell, a small build of Chromium
 * for headless use. The project names the exact build in its
 * `vsnap-browser.json` (see project-browser.ts). It is launched with one
 * fixed value for every setting that differs between machines. A global
 * setup step installs it if it is missing, before the first test.
 */

import { existsSync, readFileSync } from 'node:fs';
import { dirname, extname, join, relative, resolve } from 'node:path';
import { playwright } from '@vitest/browser-playwright';
import { configDefaults, type Plugin, type TestProjectInlineConfiguration } from 'vitest/config';
import type { BrowserConfigOptions, Reporter } from 'vitest/node';
import { findExecutable, installBrowser } from './browser-store.ts';
import { createRunState, createVisualCommands } from './commands.ts';
import { type FontFamilies, resolveFonts, type ResolvedFonts } from './fonts.ts';
import { recordInCommandMode, type ResolvedCall } from './command-mode.ts';
import { createInstallPlugin } from './install-browser.ts';
import { createLayout, type VisualLayout } from './layout.ts';
import { toDisplayPath } from './paths.ts';
import { findProjectBrowser, type ProjectBrowser } from './project-browser.ts';
import { forgetFingerprint, isLeftOutByCommandLine, mustRebundle, recordFingerprint } from './rebundle.ts';
import { findCandidatesOfFiles, registerRoot, toFileKey } from './references.ts';
import { createVisualReporter } from './reporter.ts';
import { claimTestFiles, describeProblems, escapeGlob, findVisualTestFiles, type VisualTestFiles } from './test-files.ts';

// ---------------------------------------------------------------------------
// Options
// ---------------------------------------------------------------------------

export interface VsnapOptions {
    /** The name of the Vitest project that the visual tests run in. The default is `visual`. */
    readonly name?: string;
    /**
     * The folder that holds the visual tests and `vsnap.config.ts`, which the
     * other paths are relative to. For the `vsnap()` plugin, a relative root
     * is relative to Vitest's root, which is also the default. For
     * `vsnapProjects()`, the default is the folder that Vitest runs in.
     */
    readonly root?: string;
    /**
     * Globs for the visual test files, relative to the root. The default is
     * `DEFAULT_INCLUDE`, the `*.test.ts` and `*.test.tsx` files in
     * `visual-tests` folders.
     */
    readonly include?: readonly string[];
    /**
     * Globs for files that `include` matches but that aren't visual test
     * files, relative to the root, such as a folder of fixtures. By default,
     * there are none.
     */
    readonly exclude?: readonly string[];
    /**
     * Where each reference image is kept, as a path template relative to the
     * root. The variables are `{testFileDir}`, `{testFileName}`,
     * `{testFileStem}`, `{testFilePath}` and `{imageName}`. `{imageName}`
     * must appear once, in the file name, which ends in `.png`. The default
     * is `DEFAULT_REFERENCE_PATH`: beside each test file, named for the
     * file's stem and the image.
     */
    readonly referencePath?: string;
    /**
     * The size budget, which is the most pixels an image may have. A smooth
     * view over the budget is drawn at a lower resolution to fit (half, a
     * quarter, and so on). Pixel art is always drawn at full size, so it
     * fails when over the budget. Images cost storage in every
     * version of every reference, and they cost drawing time. The default is
     * `DEFAULT_MAX_PIXELS`.
     */
    readonly maxPixels?: number;
    /**
     * A Vite config for the project to extend, relative to the root. By
     * default, it inherits the config that it's listed in, plugins included,
     * as Vitest's `extends: true` does. A monorepo whose views need a
     * package's own Vite config names it here.
     */
    readonly viteConfig?: string;
    /**
     * The project's `vsnap.config.ts`, relative to the root, which holds its
     * options for its views and runs in the test page. By default, it is
     * `vsnap.config.ts` (or `.mts`, `.js` or `.mjs`) in the root, if there
     * is one. Naming it shows a reader of the Vitest config
     * where the rest of v-snap's settings are.
     */
    readonly vsnapConfig?: string;
    /**
     * The project's own fonts for canvas text, by family name, as paths
     * relative to the root. Text that asks for a registered family draws in
     * it, laid out and drawn by v-snap as its own fonts are, so images still
     * repeat on every machine, and its font list needs no generic family.
     * Each family takes one file, a list of files, or faces that give their
     * `weight` and `style`, which are read from each file by default. A face
     * is picked for each weight and style as CSS picks one. The keys
     * `sans-serif` and `monospace` replace v-snap's own fonts for those
     * families. By default, there are none, and canvas text draws in
     * v-snap's own fonts.
     */
    readonly fonts?: FontFamilies;
}

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

/** The default size budget, which is about a 960 by 540 screen. */
export const DEFAULT_MAX_PIXELS = 500_000;

/** The default name of the Vitest project. */
export const DEFAULT_NAME = 'visual';

// ---------------------------------------------------------------------------
// Factory
// ---------------------------------------------------------------------------

/**
 * Returns the Vitest project for a project's visual tests, in an array to
 * spread into the config's `test.projects`. The array is empty if there are
 * no visual test files yet. The project brings v-snap's reporter with it,
 * which prints the visual tests' summary. After a complete run, the reporter
 * also checks every reference image, and handles the reference images that
 * the tests didn't use. The config's other projects must leave out the visual
 * test files themselves.
 */
export function vsnapProjects(options: VsnapOptions = {}): TestProjectInlineConfiguration[] {
    // The draw command adds a project of its own, for the file that it draws.
    if (recordInCommandMode({ options, isPlugin: false })) return [];
    return createVsnapProjects(options).projects;
}

/**
 * Returns v-snap's project, if there are test files for it, and its plugin.
 * Vitest calls the plugin's `configureVitest` for each project that it starts
 * with, which adds v-snap's reporter to the run. The `vsnap()` plugin adds
 * the project once the run has started, so Vitest never calls it for that
 * project, and the `vsnap()` plugin calls it instead.
 */
export function createVsnapProjects(options: VsnapOptions): { projects: TestProjectInlineConfiguration[]; plugin: Plugin } {
    const root = resolve(options.root ?? process.cwd());
    const name = options.name ?? DEFAULT_NAME;
    const layout = createLayout({ root, include: options.include, exclude: options.exclude, referencePath: options.referencePath });
    registerRoot(root);
    const found = findVisualTestFiles(layout);
    warnOfProblems(found.problems);
    const testFiles = found.files.map((file) => resolve(root, file));
    claimTestFiles(name, testFiles.map((file) => ({ key: toFileKey(file), file })));
    const state = createRunState();
    const viewConfig = findViewConfig(root, options.vsnapConfig);
    if (viewConfig !== undefined) checkViewConfig(viewConfig);
    const fonts = resolveFonts(root, options.fonts);
    const findBrowser = createBrowserFinder(layout, testFiles);
    const reporter = createVisualReporter({ layout, state, findBrowser, projectName: name, testFiles, problems: found.problems, viewConfig });
    const plugin = createVsnapPlugin({ reporter, name, root, isDefaultRoot: options.root === undefined, files: () => findVisualTestFiles(layout), initialFiles: found });
    if (found.files.length === 0) return { projects: [], plugin };
    const project = createVisualProject({
        // A run that leaves the project out never bundles for it.
        rebundle: isLeftOutByCommandLine([name]) ? false : mustRebundle({ name, root }),
        root,
        name,
        files: found.files,
        commands: createVisualCommands({ layout, state, findBrowser }),
        findBrowser,
        viewConfig,
        plugin,
        maxPixels: options.maxPixels ?? DEFAULT_MAX_PIXELS,
        beside: undefined,
        viteConfig: options.viteConfig,
        fonts,
    });
    return { projects: [project], plugin };
}

/**
 * Returns the project that draws a `vsnap` call's images in a chosen browser,
 * for the `upgrade-browser` command. It's the project that runs the call's
 * tests, but for its browser, its commands and its name.
 */
export function createUpgradeProject(options: {
    readonly call: ResolvedCall;
    /** The test files to run, as absolute paths. */
    readonly files: readonly string[];
    readonly findBrowser: () => ProjectBrowser;
    readonly commands: NonNullable<BrowserConfigOptions['commands']>;
}): TestProjectInlineConfiguration {
    const { call } = options;
    return createCommandProject({ ...options, suffix: 'upgrade', maxPixels: call.maxPixels ?? DEFAULT_MAX_PIXELS, beside: undefined });
}

/**
 * Returns the project that draws files for the `draw` command, with the
 * settings of the `vsnap` call that covers them.
 */
export function createDrawProject(options: {
    readonly call: ResolvedCall;
    /** The files to draw, as absolute paths. */
    readonly files: readonly string[];
    readonly maxPixels: number;
    /** What the command shows beside each picture, if anything. */
    readonly beside: string | undefined;
    readonly commands: NonNullable<BrowserConfigOptions['commands']>;
}): TestProjectInlineConfiguration {
    const { call, files } = options;
    const layout = createLayout(call);
    return createCommandProject({
        call,
        suffix: 'draw',
        files,
        extraSources: [...new Set(files.map((file) => dirname(file)))].sort(),
        maxPixels: options.maxPixels,
        beside: options.beside ?? '',
        commands: options.commands,
        // The browser that the project's tests use, so that a drawing looks like its reference.
        findBrowser: createBrowserFinder(layout, findVisualTestFiles(layout).files.map((path) => resolve(call.root, path))),
    });
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/**
 * Creates a project for one of v-snap's commands, with the settings of a
 * `vsnap` call. It has a name of its own, and so a cache of bundled
 * libraries of its own, so that the command doesn't disturb the cache of the
 * visual tests.
 */
function createCommandProject(options: {
    readonly call: ResolvedCall;
    /** What the project's name ends with, after the call's name. */
    readonly suffix: string;
    readonly files: readonly string[];
    readonly extraSources?: readonly string[];
    readonly maxPixels: number;
    readonly beside: string | undefined;
    readonly commands: NonNullable<BrowserConfigOptions['commands']>;
    readonly findBrowser: () => ProjectBrowser;
}): TestProjectInlineConfiguration {
    const { call } = options;
    const { root } = call;
    const source = { name: `${call.name ?? DEFAULT_NAME}-${options.suffix}`, root, extraSources: options.extraSources };
    const viewConfig = findViewConfig(root, call.vsnapConfig);
    if (viewConfig !== undefined) checkViewConfig(viewConfig);
    const rebundle = mustRebundle(source);
    recordFingerprint(source);
    return createVisualProject({
        rebundle,
        root,
        name: source.name,
        files: options.files.map((file) => relative(root, file).replaceAll('\\', '/')),
        commands: options.commands,
        findBrowser: options.findBrowser,
        viewConfig,
        plugin: { name: 'v-snap' },
        maxPixels: options.maxPixels,
        beside: options.beside,
        viteConfig: call.viteConfig,
        fonts: resolveFonts(root, call.fonts),
    });
}

/** Creates the Vitest project that the visual tests run in. */
function createVisualProject(options: {
    /** Whether Vite must bundle the libraries afresh, since the sources changed. */
    readonly rebundle: boolean;
    readonly root: string;
    readonly maxPixels: number;
    /** What the `draw` command shows beside each picture, or an empty string if it shows the pictures alone. For a project that runs tests, it's undefined. */
    readonly beside: string | undefined;
    readonly viteConfig: string | undefined;
    /** The project's own fonts, checked. */
    readonly fonts: ResolvedFonts;
    readonly name: string;
    readonly files: readonly string[];
    readonly commands: NonNullable<BrowserConfigOptions['commands']>;
    /** Returns the browser that the project draws with. */
    readonly findBrowser: () => ProjectBrowser;
    /** The project's `vsnap.config.ts`, if it has one. */
    readonly viewConfig: string | undefined;
    readonly plugin: Plugin;
}): TestProjectInlineConfiguration {
    const files = options.files;
    const setupFiles = [SETUP_FILE];
    // The scan's globs are relative to the root.
    const viewConfig = options.viewConfig === undefined ? [] : [escapeGlob(relative(options.root, options.viewConfig).replaceAll('\\', '/'))];
    const test = {
        name: options.name,
        // Each file is a glob to Vitest, so its name is escaped.
        include: files.map(escapeGlob),
        // The project runs one file at a time, so it needs a group of its
        // own, after the projects that run several at once. Its tests never
        // run concurrently, whatever the config they inherit says, since
        // they share a page.
        sequence: { groupOrder: GROUP_ORDER, concurrent: false },
        globalSetup: [INSTALL_BROWSER],
        isolate: false,
        fileParallelism: false,
        setupFiles,
        testTimeout: 30_000,
        provide: {
            vsnapMaxPixels: options.maxPixels,
            vsnapConfigFile: toDisplayPath(options.viewConfig ?? join(options.root, VIEW_CONFIG_NAMES[0])),
            vsnapFonts: options.fonts.families,
            vsnapIsDrawing: options.beside !== undefined,
            vsnapBeside: options.beside ?? '',
        },
        browser: {
            enabled: true,
            headless: true,
            screenshotFailures: false,
            dependencySourcemaps: false,
            // Fixed, for a view that reads the window's size or its media queries.
            viewport: { width: 1280, height: 800 },
            provider: playwright({
                launchOptions: createLaunchOptions(options.findBrowser),
                contextOptions: { locale: 'en-US', timezoneId: 'UTC', deviceScaleFactor: 1, colorScheme: 'dark', reducedMotion: 'reduce' },
            }),
            // Named, so that the project's name has no "(chromium)" after it.
            instances: [{ browser: 'chromium', name: options.name }],
            commands: options.commands,
        },
    } satisfies TestProjectInlineConfiguration['test'];
    return {
        root: options.root,
        plugins: [options.plugin, createOwnSettingsPlugin(test), createFontFoldersPlugin(options.fonts.folders), createInstallPlugin(() => installMissingBrowser(options.findBrowser))],
        // The page imports the project's vsnap.config.ts by this name. Vite
        // resolves the import as it resolves a test's, so both get one module.
        resolve: { alias: { 'virtual:vsnap-config': options.viewConfig ?? NO_CONFIG } },
        // The project inherits the config it is listed in, plugins included, as
        // Vitest's `extends: true` does, unless a Vite config is named.
        extends: options.viteConfig === undefined ? true : resolve(options.root, options.viteConfig),
        // Every file runs in one page, so Vite must bundle every library that
        // the tests import before the run starts. Vite scans the test files
        // and the harness's setup for them. It bundles afresh when the
        // sources changed since the last run, and reuses its cache when they
        // didn't, which saves most of a second (see rebundle.ts).
        //
        // v-snap itself is never bundled. The setup file loads v-snap's page
        // code by path, so a bundled copy for the tests would be a second
        // copy, and it would hold a copy of the project's vsnap.config.ts.
        // So Vite can't scan v-snap's code for the libraries it imports, and
        // they are named instead.
        optimizeDeps: {
            entries: [...files.map(escapeGlob), ...setupFiles.map((file) => escapeGlob(file.replaceAll('\\', '/'))), ...viewConfig],
            exclude: [...PACKAGE_ENTRIES],
            include: ['v-snap > fontkit', 'v-snap > woff2-encoder/decompress', ...RENDERERS.filter((name) => isInstalled(name, options.root))],
            force: options.rebundle,
        },
        test,
    };
}

/**
 * Returns a function that finds the browser that a project draws with, and
 * remembers it. It's found only when it's needed, since that can mean
 * reading the project's references, and an error in it shouldn't stop a run
 * that leaves the visual tests out.
 */
function createBrowserFinder(layout: VisualLayout, testFiles: readonly string[]): () => ProjectBrowser {
    let found: ProjectBrowser | undefined;
    // The candidates include a reference that Git LFS hasn't fetched, which
    // still shows that the project isn't new.
    return () => found ??= findProjectBrowser({ root: layout.root, listReferences: () => findCandidatesOfFiles(layout, testFiles, []) });
}

/** Installs a project's browser, if it isn't installed yet. */
function installMissingBrowser(findBrowser: () => ProjectBrowser): void {
    const { browser } = findBrowser();
    if (findExecutable(browser) === undefined) installBrowser(browser);
}

/**
 * Returns the options that Playwright launches the browser with. Vitest
 * launches the browser as soon as its config is loaded, to save time. Later,
 * after the step that installs a missing browser, it reads the options again,
 * and launches the browser afresh only if they changed. So the browser's
 * path is a getter, which finds the browser each time until it's installed.
 */
function createLaunchOptions(findBrowser: () => ProjectBrowser): { readonly args: string[]; readonly executablePath: string | undefined } {
    let path: string | undefined;
    return {
        args: BROWSER_ARGS,
        get executablePath() {
            try {
                path ??= findExecutable(findBrowser().browser);
            }
            catch {
                // The install step meets the same error, and stops the run with it.
            }
            return path;
        },
    };
}

/**
 * Returns the plugin that gives a visual project its own settings back, in
 * place of those that it inherits. A project that inherits a config
 * (`extends: true`) loads it again, and Vite merges the config's `test`
 * block into the project's own, joining lists. So without the plugin, the
 * project would get the unit tests' files, their setup files, which would
 * run in the browser page, their environment, and their browser settings,
 * which would run each visual test again in a browser that v-snap didn't set
 * up. Vitest reads `test` once Vite has resolved the config, so the plugin
 * puts the project's own settings back then. The project inherits the rest,
 * such as `alias` and `server`, as the unit tests' views need them too.
 */
function createOwnSettingsPlugin(own: { readonly include: readonly string[]; readonly setupFiles: readonly string[]; readonly browser: object }): Plugin {
    return {
        name: 'v-snap:own-settings',
        configResolved: (resolved) => {
            const test = (resolved as unknown as { test?: Record<string, unknown> }).test;
            if (test === undefined) return;
            test.include = [...own.include];
            test.exclude = [...configDefaults.exclude];
            test.setupFiles = [...own.setupFiles];
            test.browser = own.browser;
            for (const key of UNIT_ONLY_SETTINGS) delete test[key];
        },
    };
}

/**
 * Returns the plugin that lets the page fetch the project's own font files,
 * wherever they are. It adds each file's folder to the folders that Vite
 * may serve (`server.fs.allow`), once Vite has resolved the config. Setting
 * the option in the config instead would replace the folders that Vite
 * allows by default, such as the workspace's root.
 */
function createFontFoldersPlugin(folders: readonly string[]): Plugin {
    return {
        name: 'v-snap:font-folders',
        configResolved: (resolved) => {
            const allow = resolved.server.fs.allow as string[];
            for (const folder of folders) {
                const path = folder.replaceAll('\\', '/');
                if (!allow.includes(path)) allow.push(path);
            }
        },
    };
}

/** The settings of a config's `test` block that belong to its unit tests, and that a visual project leaves out. */
const UNIT_ONLY_SETTINGS = ['includeSource', 'environment', 'environmentOptions'] as const;

/**
 * Returns the plugin of one `vsnap` call's project. Vitest calls its
 * `configureVitest` before it makes its reporters, and again after each
 * restart.
 *
 * - It adds v-snap's reporter to the run, so that the config needn't add it.
 *   A run that filters out v-snap's project doesn't have v-snap's reporter.
 * - It records the sources' fingerprint, since the project bundles its
 *   libraries in this run. In watch mode, a changed script makes the next
 *   decision read the sources again.
 * - In watch mode, it restarts Vitest when a visual test file is added or
 *   deleted. The project's files are found when the config loads, so a rerun
 *   alone would miss the change. Vitest restarts the same way when its own
 *   config changes.
 */
function createVsnapPlugin(options: {
    readonly reporter: Reporter;
    /** The `vsnap` call's name, for its sources' fingerprint. */
    readonly name: string;
    readonly root: string;
    /** Whether the root is the default, the folder that Vitest runs in. */
    readonly isDefaultRoot: boolean;
    /** Returns the project's visual test files, read afresh. */
    readonly files: () => VisualTestFiles;
    readonly initialFiles: VisualTestFiles;
}): Plugin {
    const initial = options.initialFiles.files.join('\n');
    const watched = new WeakSet<object>();
    return {
        name: 'v-snap',
        configureVitest: ({ vitest }) => {
            const reporters = vitest.config.reporters as unknown[];
            if (!reporters.includes(options.reporter)) reporters.push(options.reporter);
            // The project runs, and so bundles, in this run.
            recordFingerprint({ name: options.name, root: options.root });
            // The project's files were found when the config loaded, from the
            // folder that Vitest runs in, before Vitest's own root was known.
            if (options.isDefaultRoot && toFileKey(vitest.config.root) !== toFileKey(options.root)) {
                throw new Error(
                    `v-snap's root is the folder that Vitest runs in, ${toDisplayPath(options.root)}, but Vitest's own root is ${toDisplayPath(vitest.config.root)}, `
                    + 'as `vitest --root`, or a config in another folder, sets it. Give v-snap the root yourself, such as vsnapProjects({ root: import.meta.dirname }).',
                );
            }
            const server = vitest.vite;
            if (!vitest.config.watch || watched.has(server)) return;
            watched.add(server);
            server.watcher.on('all', (event, file) => {
                // Only a script can be a test file, or import a library, so the
                // actual images that a run writes are ignored.
                if (!SCRIPT_FILE.test(file)) return;
                forgetFingerprint();
                if (event !== 'add' && event !== 'unlink') return;
                // An error here would end Vitest, so it is reported instead.
                let found: VisualTestFiles;
                try {
                    found = options.files();
                }
                catch (error) {
                    console.warn(`v-snap: couldn't list the visual test files after ${file} was added or deleted, so it kept the files it had: ${error instanceof Error ? error.message : String(error)}`);
                    return;
                }
                warnOfProblems(found.problems);
                if (found.files.join('\n') === initial) return;
                // Vitest makes this restart the whole run, as it does for its
                // own config.
                void server.restart();
            });
        },
    };
}

/**
 * Warns once about each visual test file that can't run. The run fails over
 * them only when v-snap's project runs, through the reporter, so they don't
 * stop a run of the other tests, or a tool that lists the tests.
 */
function warnOfProblems(problems: VisualTestFiles['problems']): void {
    const fresh = problems.filter((p) => !WARNED.has(`${p.file}: ${p.problem}`));
    if (fresh.length === 0) return;
    for (const p of fresh) WARNED.add(`${p.file}: ${p.problem}`);
    console.warn(`v-snap: ${describeProblems(fresh)}`);
}

/**
 * Returns the path of a project's `vsnap.config`: the one that the
 * `vsnapConfig` option names, or the one in its root, if it has one. It
 * throws if the option names a file that doesn't exist.
 */
function findViewConfig(root: string, named: string | undefined): string | undefined {
    if (named !== undefined) {
        const path = resolve(root, named);
        if (!existsSync(path)) throw new Error(`v-snap's vsnapConfig option names ${toDisplayPath(path)}, which doesn't exist.`);
        return path;
    }
    for (const name of VIEW_CONFIG_NAMES) {
        const path = join(root, name);
        if (existsSync(path)) return path;
    }
    return undefined;
}

/**
 * Checks a project's `vsnap.config` by its text, without running it, since
 * it runs in the test page. It throws if the file has no default export,
 * which v-snap reads.
 */
function checkViewConfig(file: string): void {
    // `export default config`, or `export { config as default }`.
    if (!/\bexport\s+default\b|\bas\s+default\b/.test(readFileSync(file, 'utf8'))) {
        throw new Error(`${toDisplayPath(file)} has no default export. v-snap reads the config from it, so export the config as the default: export default defineVsnapConfig({ ... }).`);
    }
}

/**
 * Returns whether a package is installed where a project's root can import
 * it, in a `node_modules` folder in the root or above it.
 */
function isInstalled(name: string, root: string): boolean {
    for (let dir = root; ; dir = dirname(dir)) {
        if (existsSync(join(dir, 'node_modules', name, 'package.json'))) return true;
        if (dirname(dir) === dir) return false;
    }
}

/** The names of this package's entry points that run in the test page. */
const PACKAGE_ENTRIES = ['v-snap', 'v-snap/pixi', 'v-snap/three'];

/** The libraries that v-snap's support for Pixi and three.js imports, which a project installs if it uses them. */
const RENDERERS = ['pixi.js', 'three'];

/** The extension of this package's modules: `.ts` in its source, and `.js` once built. */
const EXTENSION = extname(import.meta.filename);

/** The config of a project that doesn't have a `vsnap.config`, which leaves every option at its default. */
const NO_CONFIG = resolve(import.meta.dirname, '..', 'browser', `no-config${EXTENSION}`);

/** Matches the files that can be visual test files. */
const SCRIPT_FILE = /\.[cm]?[jt]sx?$/;

/**
 * The visual test files that this process has warned about, since they can't
 * run. Vitest loads its config several times in one run, each time with a
 * fresh copy of this module, so the set is kept on the process, and each
 * warning is shown once.
 */
const WARNED: Set<string> = ((globalThis as { vsnapWarned?: Set<string> }).vsnapWarned ??= new Set());

/**
 * The group that v-snap's projects run in. Vitest runs groups in order, and
 * projects that share a group must share how many files run at once. A
 * project's own projects are in group 0 unless it says otherwise, and some
 * use 1, 2 and so on, so v-snap's group is well past them, and its projects
 * run after them.
 */
const GROUP_ORDER = 1000;

/** The names that a project's `vsnap.config` may have. */
const VIEW_CONFIG_NAMES = ['vsnap.config.ts', 'vsnap.config.mts', 'vsnap.config.js', 'vsnap.config.mjs'];

/** The file that sets each page up before its tests, from this package. */
const SETUP_FILE = resolve(import.meta.dirname, '..', 'browser', `setup${EXTENSION}`);

/** The global setup step that installs the project's browser if it is missing. */
const INSTALL_BROWSER = resolve(import.meta.dirname, `install-browser${EXTENSION}`);

/** The browser's switches. They fix the settings that would otherwise differ between machines. */
const BROWSER_ARGS = [
    // WebGL runs on the CPU, in SwiftShader, so every system runs the same
    // code.
    '--use-angle=swiftshader',
    '--enable-unsafe-swiftshader',
    // 2D drawing runs on the CPU too, and so does everything else.
    '--disable-accelerated-2d-canvas',
    '--disable-gpu-rasterization',
    '--disable-gpu',
    '--disable-gpu-compositing',
    // Text uses grayscale antialiasing, and hinting is off. Hinting snaps
    // glyphs to the pixel grid. With it off, Linux keeps the fraction of
    // each character's advance (its width), as Windows and macOS do.
    '--disable-lcd-text',
    '--font-render-hinting=none',
    '--force-color-profile=srgb',
    '--force-device-scale-factor=1',
    // Scroll bars would make the window's inner size differ between systems.
    '--hide-scrollbars',
];
