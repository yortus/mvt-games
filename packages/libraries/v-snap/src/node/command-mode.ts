/**
 * Command mode, in which v-snap's commands, such as `v-snap draw`, run
 * Vitest. A command makes projects of its own. So in command mode, a
 * config's `vsnap` calls don't add their projects. Each one records its
 * options instead, and the command picks the calls that it needs.
 *
 * Vitest loads a config several times in a run, and may load a fresh copy of
 * this module each time, so the mode is kept on the process.
 */

import { isAbsolute, relative, resolve } from 'node:path';
import type { VsnapOptions } from './config.ts';

// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

/** A `vsnap()` or `vsnapProjects()` call of a config, as command mode records it. */
export interface RecordedCall {
    readonly options: VsnapOptions;
    /**
     * Whether the call is the plugin's, whose root is relative to Vitest's
     * root. The root of a `vsnapProjects()` call is relative to the folder
     * that Vitest runs in.
     */
    readonly isPlugin: boolean;
}

/** The options of a recorded call, with its root as an absolute path. */
export type ResolvedCall = VsnapOptions & { readonly root: string };

// ---------------------------------------------------------------------------
// Functions
// ---------------------------------------------------------------------------

/** Puts the process in command mode, and forgets the calls of any config that was loaded before. */
export function startCommandMode(): void {
    (globalThis as CommandModeGlobal).vsnapCommandCalls = [];
}

/** Records a `vsnap` call, and returns true, if the process is in command mode. Otherwise, it returns false. */
export function recordInCommandMode(call: RecordedCall): boolean {
    const calls = (globalThis as CommandModeGlobal).vsnapCommandCalls;
    calls?.push(call);
    return calls !== undefined;
}

/** Returns the options of each recorded call, with its root as an absolute path. */
export function listCalls(vitestRoot: string, calls: readonly RecordedCall[] = (globalThis as CommandModeGlobal).vsnapCommandCalls ?? []): ResolvedCall[] {
    return calls.map(({ options, isPlugin }) => ({ ...options, root: resolve(isPlugin ? vitestRoot : process.cwd(), options.root ?? '.') }));
}

/** Returns the call whose root holds a file. If several do, the nearest root wins. If none does, it returns undefined. */
export function findCallFor(file: string, calls: readonly ResolvedCall[]): ResolvedCall | undefined {
    let nearest: ResolvedCall | undefined;
    for (const call of calls) {
        // Both roots hold the file, so the longer one is the nearer.
        if (isInside(call.root, file) && (nearest === undefined || call.root.length > nearest.root.length)) nearest = call;
    }
    return nearest;
}

/** Returns whether a folder holds a file, at any depth. */
export function isInside(folder: string, file: string): boolean {
    const path = relative(folder, file);
    return path !== '' && !/^\.\.([\\/]|$)/.test(path) && !isAbsolute(path);
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** The process's record of the calls, which is there only in command mode. */
interface CommandModeGlobal {
    vsnapCommandCalls?: RecordedCall[];
}
