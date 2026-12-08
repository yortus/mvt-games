/**
 * On macOS, v-snap starts the browser through a launcher, which is a small
 * shell script. The launcher makes the browser use classic scroll bars,
 * whatever the system's setting says.
 *
 * macOS has two scroll bar styles. Classic scroll bars are always shown,
 * and they use some of the content's width. Overlay scroll bars appear over
 * the content while it scrolls. The "Show scroll bars" setting, in System
 * Settings under Appearance, selects the style. By default, the style
 * depends on whether a mouse is connected. Chromium reads the style from
 * the system, and the style changes the size of a `<select>` and of a
 * `<textarea>`. The `--hide-scrollbars` switch only stops Chromium drawing
 * the scroll bars, so those sizes still change. Without the launcher, one
 * Mac would draw its form controls in two ways, with a mouse and without
 * one.
 *
 * A macOS program reads a setting from its own arguments before it reads
 * the user's settings. So the arguments `-AppleShowScrollBars Always` set
 * the style for the browser alone, and the user's settings stay as they
 * are. Playwright rejects these arguments in its launch options, because
 * `Always` isn't a switch. The launcher adds them instead. With classic
 * scroll bars, a Mac draws the controls as Windows and Linux do, and as
 * every project's reference images show them.
 *
 * Chromium also reads `Always` as the name of a page to open. So the
 * browser starts with one extra page, for a file that doesn't exist. Tests
 * never see that page.
 */

import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { OUT_DIR } from './paths.ts';

// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

/** A value of macOS's "Show scroll bars" setting. `Always` selects classic scroll bars, and `WhenScrolling` selects overlay ones. */
export type ShowScrollBars = 'Always' | 'WhenScrolling';

/** The settings that a launcher is written from. */
export interface BrowserLauncherOptions {
    /** The path of the browser that the launcher starts. */
    readonly browser: string;
    /**
     * The scroll bar style that the browser uses. The default is `Always`,
     * which v-snap's own launcher uses. A test also writes a launcher for
     * `WhenScrolling`, to show that the argument sets the style.
     */
    readonly showScrollBars?: ShowScrollBars;
}

// ---------------------------------------------------------------------------
// Functions
// ---------------------------------------------------------------------------

/**
 * Returns the path of the launcher that v-snap starts the browser through.
 * It returns undefined on every system but macOS, where the browser starts
 * without one. The path is the same for every run in a repository. So the
 * config can name the file before the global setup step writes it.
 */
export function findBrowserLauncher(platform: NodeJS.Platform = process.platform): string | undefined {
    return platform === 'darwin' ? join(OUT_DIR, 'launch-headless-shell.sh') : undefined;
}

/**
 * Returns a launcher's script. The script replaces its own process with the
 * browser (`exec`), so the browser keeps the pipes that Playwright drives
 * it through. The browser receives the script's arguments, then the two
 * that set the scroll bar style.
 */
export function createLauncherScript(options: BrowserLauncherOptions): string {
    return `#!/bin/sh\nexec ${quoteForShell(options.browser)} "$@" -AppleShowScrollBars ${options.showScrollBars ?? 'Always'}\n`;
}

/**
 * Writes a launcher's file, and marks it as a program that the system can
 * run. It leaves a file that already holds the same script as it is. It
 * writes a new script beside the file, then renames it over the file. So
 * another run that starts its browser at that moment reads a whole script,
 * the old one or the new one.
 */
export function writeBrowserLauncher(options: BrowserLauncherOptions & { readonly file: string }): void {
    const script = createLauncherScript(options);
    if (existsSync(options.file) && readFileSync(options.file, 'utf8') === script) return;
    mkdirSync(dirname(options.file), { recursive: true });
    const draft = `${options.file}.${process.pid}`;
    writeFileSync(draft, script, { mode: 0o755 });
    renameSync(draft, options.file);
}

/**
 * Returns the path of the headless shell that a Playwright launches, from
 * that Playwright's own list of browsers. Playwright chooses the build from
 * the machine's processor, so only its list has the right path. It throws
 * if the list doesn't name the browser, or if the browser isn't installed.
 */
export function findHeadlessShell(playwright: string): string {
    const fromPlaywright = createRequire(join(playwright, 'package.json'));
    // Playwright's own entry point loads this bundle too, so the run doesn't load it twice.
    const bundle = fromPlaywright('playwright-core/lib/coreBundle') as PlaywrightBundle;
    const path = bundle.registry?.registry?.findExecutable?.('chromium-headless-shell')?.executablePath?.();
    if (path === undefined || !existsSync(path)) {
        throw new Error(
            `v-snap couldn't find Playwright's headless shell${path === undefined ? '' : `, which should be at ${path}`}. On macOS, v-snap starts it through a launcher, so it needs the path. `
            + 'Check that the project installs the Playwright version that v-snap\'s package.json names. If it does, report this to v-snap.',
        );
    }
    return path;
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/**
 * The part of Playwright's bundle that lists its browsers. Playwright
 * doesn't document it, so another version may lack any step of the path
 * into it.
 */
interface PlaywrightBundle {
    readonly registry?: {
        readonly registry?: {
            readonly findExecutable?: (name: string) => { readonly executablePath?: () => string | undefined } | undefined;
        };
    };
}

/**
 * Returns a path as one word of a shell script, in single quotes. Inside
 * them, the shell keeps every character as it is, so only a single quote
 * needs care. The function ends the quotes there, writes the quote
 * escaped, and starts them again.
 */
function quoteForShell(path: string): string {
    return `'${path.replaceAll('\'', '\'\\\'\'')}'`;
}
