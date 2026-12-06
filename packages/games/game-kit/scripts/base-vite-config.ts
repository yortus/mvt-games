/**
 * The part of a Vite config that a game and a site both need: how this repo
 * resolves its own packages, the plugins every game may use, and HTTPS for
 * a phone on the network. `defineGameConfig` builds a standalone game's
 * config on it, and the site kit's `defineSiteConfig` builds each site's.
 */

import basicSsl from '@vitejs/plugin-basic-ssl';
import { defaultClientConditions, defaultServerConditions, type PluginOption, type UserConfig } from 'vite';
import { dataFilesPlugin } from './vite-plugin-data-files.ts';
import { spritesheetPlugin } from './vite-plugin-spritesheet.ts';

// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

/** The base config. Its `root` and `plugins` are always set, so a config built on it can add to them. */
export interface BaseViteConfig extends UserConfig {
    /** The package's folder, with its Windows drive letter in upper case. */
    readonly root: string;
    readonly plugins: PluginOption[];
}

// ---------------------------------------------------------------------------
// Options
// ---------------------------------------------------------------------------

export interface BaseViteConfigOptions {
    /** The package's folder: the one its `vite.config.ts` is in. */
    readonly root: string;
    /** Vite's mode. In `https` mode, the dev server serves over HTTPS. */
    readonly mode: string;
    /**
     * Data files that dev-only editor pages may save, by name, each a path from
     * the package's folder, such as a game's robot shapes for its editor. See
     * `vite-plugin-data-files.ts`. Only on the dev server.
     */
    readonly dataFiles?: Readonly<Record<string, string>>;
    /**
     * Folders that dev-only editor pages may save files in and delete them
     * from, by name, each a path from the package's folder, such as a game's
     * notes. See `vite-plugin-data-files.ts`. Only on the dev server.
     */
    readonly dataFolders?: Readonly<Record<string, string>>;
}

// ---------------------------------------------------------------------------
// Factory
// ---------------------------------------------------------------------------

/** Creates the base config for the package at `options.root`. */
export function createBaseViteConfig(options: BaseViteConfigOptions): BaseViteConfig {
    const { mode, dataFiles, dataFolders } = options;
    const plugins: PluginOption[] = [spritesheetPlugin()];
    if (dataFiles !== undefined || dataFolders !== undefined) plugins.push(dataFilesPlugin({ files: dataFiles, folders: dataFolders }));
    // `npm run dev:https` serves over HTTPS with a self-signed certificate, so
    // a phone on the network can play sound. Sound needs a secure page,
    // because only a secure page has `AudioWorklet`. Over plain HTTP, only
    // `localhost` is secure.
    if (mode === HTTPS_MODE) plugins.push(basicSsl());
    return {
        root: toUpperCaseDrive(options.root),
        publicDir: false,
        plugins,
        resolve: {
            conditions: [SOURCE_CONDITION, ...defaultClientConditions],
        },
        // Vitest lists the visual tests in Node, as `vitest list` and editors'
        // test explorers do, which resolves as a server does.
        ssr: {
            resolve: { conditions: [SOURCE_CONDITION, ...defaultServerConditions] },
        },
    };
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** The `exports` condition under which each @mvtjs package resolves to its source, so nothing needs a build of them. */
const SOURCE_CONDITION = '@mvtjs/source';

/** The mode (`--mode https`) in which the dev server serves over HTTPS. */
const HTTPS_MODE = 'https';

/**
 * Returns `path` with its Windows drive letter in upper case: `V:\projects`,
 * never `v:\projects`. A shell opened at `v:\` passes its lower case on to
 * the root, but paths resolved through `node_modules` use the drive's own
 * case, `V:`. Vite's dev server then treats one file as two, and can bundle
 * a library twice. With two copies of a Pixi class, Pixi no longer
 * recognises its own objects, so it doesn't draw them. Using one case for
 * the root keeps every path the same.
 */
function toUpperCaseDrive(path: string): string {
    return path.replace(/^[a-z]:/, (drive) => drive.toUpperCase());
}
