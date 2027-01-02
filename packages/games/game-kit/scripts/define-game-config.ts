/**
 * The Vite config a standalone game's `vite.config.ts` exports: a game that
 * plays on a page of its own, rather than in a site's card wall.
 *
 * The game's page, `index.html`, sits in its folder, beside `src/`. The
 * build writes it and the game's code to the game's own `dist/`. Any other
 * page in the folder, such as an editor in `src/tools/`, is served by the
 * dev server, and left out of the build.
 */

import { resolve } from 'node:path';
import process from 'node:process';
import { defineConfig, type PluginOption, type UserConfigFnObject } from 'vite';
import { createBaseViteConfig } from './base-vite-config.ts';

// ---------------------------------------------------------------------------
// Options
// ---------------------------------------------------------------------------

export interface GameConfigOptions {
    /** The game's id, which names its folder: `my-game`, say. */
    readonly id: string;
    /** The game's folder: the one its `vite.config.ts` is in. */
    readonly root: string;
    /** Data files that the game's editor pages may save. See `BaseViteConfigOptions.dataFiles`. */
    readonly dataFiles?: Readonly<Record<string, string>>;
    /** Folders that the game's editor pages may save files in. See `BaseViteConfigOptions.dataFolders`. */
    readonly dataFolders?: Readonly<Record<string, string>>;
    /** Vite plugins of the game's own, such as one for its dev tools. */
    readonly plugins?: readonly PluginOption[];
}

// ---------------------------------------------------------------------------
// Factory
// ---------------------------------------------------------------------------

/**
 * Creates the Vite config for the game in `options.root`. The game is served
 * at `/<id>/`, unless the environment's `GAME_BASE_URL` says where, as a
 * deploy does: `/<repo>/demo/`, say. A base always ends with a slash.
 */
export function defineGameConfig(options: GameConfigOptions): UserConfigFnObject {
    const { id, dataFiles, dataFolders, plugins = [] } = options;
    const base = process.env.GAME_BASE_URL ?? `/${id}/`;
    if (!base.startsWith('/') || !base.endsWith('/')) throw new Error(`defineGameConfig: GAME_BASE_URL is ${base}, but a base starts and ends with a slash`);
    return defineConfig(({ mode }) => {
        const config = createBaseViteConfig({ root: options.root, mode, dataFiles, dataFolders });
        return {
            ...config,
            plugins: [...config.plugins, ...plugins],
            appType: 'mpa',
            base,
            // Vite's cache goes in this repo's node_modules, as the game's packages do, so the game's folder
            // gains no node_modules of its own
            cacheDir: resolve(REPO_ROOT, 'node_modules', '.vite', id),
            server: { open: base },
            build: {
                outDir: resolve(config.root, 'dist'),
                emptyOutDir: true,
                rollupOptions: {
                    // The game's page alone: its editor pages are for the dev server
                    input: { main: resolve(config.root, 'index.html') },
                },
            },
        };
    });
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** This repo's root: the kit's scripts are in packages/games/game-kit/scripts/. */
const REPO_ROOT = resolve(import.meta.dirname, '..', '..', '..', '..');
