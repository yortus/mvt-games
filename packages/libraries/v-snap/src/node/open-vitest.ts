/**
 * Opens Vitest for one of v-snap's commands, with projects that the command
 * makes in place of the config's own. The command can't leave Vitest to find
 * the config, because Vitest stops at the nearest one, which may not have a
 * `vsnap` call. A package in a monorepo often has a Vite config of its own,
 * while the call is in the repository's config. So this tries each config,
 * from a file or folder upwards, until it loads one that suits the command.
 */

import { existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { Writable } from 'node:stream';
import { stripVTControlCharacters } from 'node:util';
import type { Plugin, TestProjectInlineConfiguration } from 'vitest/config';
import { createVitest, type Reporter, type TestModule, type Vitest } from 'vitest/node';
import { listCalls, type ResolvedCall, startCommandMode } from './command-mode.ts';

// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

/** Vitest, ready to start, and what the command chose from its config. */
export interface OpenedVitest<T> {
    readonly vitest: Vitest;
    readonly chosen: T;
    readonly errorStream: ErrorStream;
}

/**
 * Where Vitest prints errors. They go to the process's own error stream,
 * except that `capture` returns what a function prints instead, so that the
 * command can print each error where it belongs. Colours are left out, unless
 * the process's error stream is a terminal.
 */
export interface ErrorStream {
    readonly stream: Writable;
    readonly capture: (print: () => void) => string;
    /** Returns everything that went to the process's own error stream. */
    readonly readPrinted: () => string;
}

// ---------------------------------------------------------------------------
// Options
// ---------------------------------------------------------------------------

export interface OpenVitestOptions<T> {
    /** The configs to try, in order, as absolute paths. */
    readonly configs: readonly string[];
    /** Returns what the command needs from a config, by its `vsnap` calls, or undefined if the config doesn't suit it. */
    readonly choose: (calls: readonly ResolvedCall[], config: string) => T | undefined;
    /** Creates the projects to run in place of the config's. */
    readonly createProjects: (chosen: T) => TestProjectInlineConfiguration[];
    readonly reporters: Reporter[];
    readonly testNamePattern?: string;
    /** What the run does with snapshots and new references, as Vitest's own option says. */
    readonly update?: 'none';
    /** The start of the error for when no config suits the command. */
    readonly notFound: string;
}

// ---------------------------------------------------------------------------
// Functions
// ---------------------------------------------------------------------------

/**
 * Opens Vitest with the first config that suits a command, and throws if none
 * does. It changes the folder that the process runs in to the one that holds
 * the config, where Vitest expects to run.
 */
export async function openVitest<T>(options: OpenVitestOptions<T>): Promise<OpenedVitest<T>> {
    const { configs } = options;
    // As Vitest's own command sets them, for configs that read them.
    process.env.TEST = 'true';
    process.env.VITEST = 'true';
    process.env.NODE_ENV ??= 'test';
    const errorStream = createErrorStream();
    const failures: string[] = [];
    for (const config of configs) {
        if (!existsSync(config)) throw new Error(`${config} doesn't exist.`);
        process.chdir(dirname(config));
        startCommandMode();
        let suited: { readonly chosen: T } | undefined;
        let isLoaded = false;
        const plugin: Plugin = {
            name: 'v-snap:command',
            // After the config's own plugins, so that its projects are replaced.
            enforce: 'post',
            config: (loaded) => {
                isLoaded = true;
                const chosen = options.choose(listCalls(resolve(loaded.test?.root ?? loaded.root ?? '.')), config);
                if (chosen === undefined) throw new Error(`${config} doesn't suit the command.`);
                suited = { chosen };
                loaded.test = { ...loaded.test, projects: options.createProjects(chosen) };
            },
        };
        try {
            const vitest = await createVitest({
                config,
                watch: false,
                run: true,
                silent: false,
                ui: false,
                update: options.update,
                coverage: { enabled: false },
                // A command draws every image, whatever goes wrong with one.
                bail: 0,
                testNamePattern: options.testNamePattern,
                reporters: options.reporters,
            }, { plugins: [plugin] }, { stdout: createSilentStream(), stderr: errorStream.stream });
            if (suited !== undefined) return { vitest, chosen: suited.chosen, errorStream };
            await vitest.close();
        }
        catch (error) {
            // The config suits the command, so the error is about the project.
            if (suited !== undefined) throw error;
            if (!isLoaded) failures.push(`${config} couldn't be loaded: ${error instanceof Error ? error.message : String(error)}`);
        }
    }
    throw new Error([
        options.notFound,
        ...configs.length === 0 ? ['There is no Vitest or Vite config in its folder, or in any folder above it.'] : ['These were tried:', ...configs.map((config) => `  ${config}`)],
        ...failures,
    ].join('\n'));
}

/**
 * Returns an absolute path. On Windows, its drive letter is a capital. A
 * shell can run a command in `v:`, and Node then takes `v:` and `V:` for
 * two folders, and loads a second copy of Vitest.
 */
export function toAbsolutePath(path: string): string {
    return resolve(path).replace(/^[a-z]:/, (drive) => drive.toUpperCase());
}

/** Returns the errors of a file that belong to none of its tests: its own, such as from an import, and its describe blocks'. */
export function listModuleErrors(module: TestModule): readonly unknown[] {
    return [...module.errors(), ...[...module.children.allSuites()].flatMap((suite) => suite.errors())];
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

function createErrorStream(): ErrorStream {
    let captured: string | undefined;
    let printed = '';
    const stream = new Writable({
        write: (chunk, _encoding, done) => {
            if (captured === undefined) {
                printed += String(chunk);
                process.stderr.write(process.stderr.isTTY ? String(chunk) : stripVTControlCharacters(String(chunk)));
            }
            else captured += String(chunk);
            done();
        },
    });
    return {
        stream,
        capture(print) {
            captured = '';
            print();
            const text = captured.trim();
            captured = undefined;
            return text;
        },
        readPrinted: () => printed,
    };
}

/** Returns a stream that drops what is written to it, for what Vitest prints about a run of tests. */
function createSilentStream(): Writable {
    return new Writable({ write: (_chunk, _encoding, done) => done() });
}
