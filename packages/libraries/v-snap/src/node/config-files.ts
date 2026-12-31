import { existsSync } from 'node:fs';
import { dirname, join } from 'node:path';

// ---------------------------------------------------------------------------
// Function
// ---------------------------------------------------------------------------

/**
 * Returns the configs that Vitest could use for a file, nearest first: one
 * from each folder that has any, from the file's folder upwards. In a folder
 * with several, it's the one that Vitest would pick.
 */
export function listConfigFiles(file: string): string[] {
    const configs: string[] = [];
    for (let dir = dirname(file); ; dir = dirname(dir)) {
        const name = CONFIG_NAMES.find((n) => existsSync(join(dir, n)));
        if (name !== undefined) configs.push(join(dir, name));
        if (dirname(dir) === dir) return configs;
    }
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** The names of the configs that Vitest reads, in the order that it looks for them. */
const CONFIG_NAMES = ['vitest.config', 'vite.config'].flatMap((name) => ['ts', 'mts', 'cts', 'js', 'mjs', 'cjs'].map((ext) => `${name}.${ext}`));
