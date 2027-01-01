/**
 * The global setup step of v-snap's project. Vitest runs it in Node, before
 * the project's first test, and only if the project has tests to run. It
 * installs the project's browser if it's missing, which happens once on each
 * machine. It also stops the run if the project's browser can't be told.
 *
 * Vitest loads this file by its path, and passes it only the project. So the
 * project carries what to run, in the plugin that `createInstallPlugin`
 * returns.
 */

import type { Plugin } from 'vitest/config';
import type { TestProject } from 'vitest/node';

// ---------------------------------------------------------------------------
// Functions
// ---------------------------------------------------------------------------

export default function runInstall(project: TestProject): void {
    const plugin = project.vite.config.plugins.find((p) => p.name === PLUGIN_NAME);
    if (plugin === undefined) throw new Error(`The project ${project.name} doesn't have v-snap's browser plugin. This is a bug in v-snap.`);
    (plugin.api as InstallApi).install();
}

/** Returns the plugin that tells this setup step how to install a project's browser. */
export function createInstallPlugin(install: () => void): Plugin {
    return { name: PLUGIN_NAME, api: { install } satisfies InstallApi };
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

const PLUGIN_NAME = 'v-snap:install-browser';

interface InstallApi {
    readonly install: () => void;
}
