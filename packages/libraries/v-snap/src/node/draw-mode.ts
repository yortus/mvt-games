/**
 * Draw mode, in which the `v-snap draw` command runs Vitest. The command
 * needs one project, for the file that it draws. So in draw mode, a config's
 * `vsnap` calls don't add their projects. Each one records its options
 * instead, and the command picks the call that covers the file.
 *
 * Vitest loads a config several times in a run, and may load a fresh copy of
 * this module each time, so the mode is kept on the process.
 */

import { isAbsolute, relative, resolve } from 'node:path';
import type { VsnapOptions } from './config.ts';

// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

/** A `vsnap()` or `vsnapProjects()` call of a config, as draw mode records it. */
export interface RecordedCall {
    readonly options: VsnapOptions;
    /**
     * Whether the call is the plugin's, whose root is relative to Vitest's
     * root. The root of a `vsnapProjects()` call is relative to the folder
     * that Vitest runs in.
     */
    readonly isPlugin: boolean;
}

// ---------------------------------------------------------------------------
// Functions
// ---------------------------------------------------------------------------

/** Puts the process in draw mode, and forgets the calls of any config that was loaded before. */
export function startDrawMode(): void {
    (globalThis as DrawModeGlobal).vsnapDrawCalls = [];
}

/** Records a `vsnap` call, and returns true, if the process is in draw mode. Otherwise, it returns false. */
export function recordInDrawMode(call: RecordedCall): boolean {
    const calls = (globalThis as DrawModeGlobal).vsnapDrawCalls;
    calls?.push(call);
    return calls !== undefined;
}

/**
 * Returns the options of the recorded call whose root holds a file, with the
 * root as an absolute path. If several do, the nearest root wins. If none
 * does, it returns undefined.
 */
export function findCallFor(options: { readonly file: string; readonly vitestRoot: string; readonly calls?: readonly RecordedCall[] }): (VsnapOptions & { readonly root: string }) | undefined {
    const calls = options.calls ?? (globalThis as DrawModeGlobal).vsnapDrawCalls ?? [];
    let nearest: (VsnapOptions & { readonly root: string }) | undefined;
    for (const call of calls) {
        const root = resolve(call.isPlugin ? options.vitestRoot : process.cwd(), call.options.root ?? '.');
        if (!isInside(root, options.file)) continue;
        // Both roots hold the file, so the longer one is the nearer.
        if (nearest === undefined || root.length > nearest.root.length) nearest = { ...call.options, root };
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

/** The process's record of the calls, which is there only in draw mode. */
interface DrawModeGlobal {
    vsnapDrawCalls?: RecordedCall[];
}
