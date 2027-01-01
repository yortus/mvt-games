/**
 * The Vite config each site's `vite.config.ts` exports: the arcade's, the
 * demos' and the puzzles'. They differ only in the site, so they share this.
 *
 * Each site is built into its own folder of the repo's `dist/`, which is its
 * Vite base under the sites' root: `<root>demos/`. Its page, `index.html`,
 * sits in its package, beside `src/`, which it loads as `/src/...`. The build
 * also writes a page for each entry (see `vite-plugin-entry-pages.ts`), with
 * the nav written in (see `site-nav.ts`). The parts a standalone game's
 * config has too come from the game kit's `createBaseViteConfig`.
 */

import { resolve } from 'node:path';
import process from 'node:process';
import { defineConfig, type Plugin, type UserConfigFnObject } from 'vite';
import { createBaseViteConfig } from '@mvtjs/game-kit/vite';
import type { SiteKind } from '@mvtjs/site-kit/arcade';
import { firstPaintThemeHtml } from './first-paint-theme.ts';
import { siteNavHtml } from './site-nav.ts';
import { entryFactsPlugin } from './vite-plugin-entry-facts.ts';
import { entryPagesPlugin } from './vite-plugin-entry-pages.ts';

// ---------------------------------------------------------------------------
// Options
// ---------------------------------------------------------------------------

export interface SiteConfigOptions {
    /** The site: its folder in the sites' root. */
    readonly site: SiteKind;
    /** The site's package: the folder its `vite.config.ts` is in. */
    readonly root: string;
    /** Entries that once lived in this site and moved to another, by id, with the site each moved to. Their old addresses send visitors on. */
    readonly movedEntries?: Readonly<Record<string, SiteKind>>;
    /** Whether the site is the root's: its build writes the root's `index.html` and `404.html`, which send visitors on to it. */
    readonly isSiteRoot?: boolean;
    /** Data files that dev-only editor pages may save. See the game kit's `BaseViteConfigOptions.dataFiles`. */
    readonly dataFiles?: Readonly<Record<string, string>>;
    /** Folders that dev-only editor pages may save files in. See the game kit's `BaseViteConfigOptions.dataFolders`. */
    readonly dataFolders?: Readonly<Record<string, string>>;
}

// ---------------------------------------------------------------------------
// Factory
// ---------------------------------------------------------------------------

export function defineSiteConfig(options: SiteConfigOptions): UserConfigFnObject {
    const { site, movedEntries, isSiteRoot, dataFiles, dataFolders } = options;
    const siteRoot = process.env.BASE_URL ?? '/';
    const museumBase = process.env.MUSEUM_BASE ?? `${siteRoot}molp/`;
    return defineConfig(({ mode }) => {
        const config = createBaseViteConfig({ root: options.root, mode, dataFiles, dataFolders });
        const root = config.root;
        return {
            ...config,
            appType: 'mpa',
            base: `${siteRoot}${site}/`,
            plugins: [
                ...config.plugins,
                entryFactsPlugin(),
                entryPagesPlugin({ site, siteRoot, movedEntries, isSiteRoot }),
                sitePagePlugin(site, siteRoot, museumBase),
            ],
            // Run alone, with `npm run dev -w @mvtjs/<site>`. `npm run dev`, from the
            // repo's root, serves every site together on one server instead
            server: {
                port: DEV_PORTS[site],
                open: `${siteRoot}${site}/`,
            },
            build: {
                outDir: resolve(root, '../../../dist', site),
                emptyOutDir: true,
                rollupOptions: {
                    // The snapshot page, for the thumbnails, is left out
                    input: { main: resolve(root, 'index.html') },
                },
            },
        };
    });
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** Each site's port, when its dev server runs alone. */
const DEV_PORTS: Readonly<Record<SiteKind, number>> = { arcade: 5173, demos: 5180, puzzles: 5185 };

/**
 * Writes into the site's page what every site's page has: the theme, from
 * the first frame, where the page marks it with `<!-- site-theme -->`, and
 * the nav, with the site's own link active, at `<!-- site-nav -->`.
 */
function sitePagePlugin(site: SiteKind, siteRoot: string, museumBase: string): Plugin {
    return {
        name: 'site-page',
        transformIndexHtml(html) {
            return html
                .replace(THEME_MARK, () => firstPaintThemeHtml(site))
                .replace(NAV_MARK, () => siteNavHtml(site, siteRoot, museumBase));
        },
    };
}

const THEME_MARK = '<!-- site-theme -->';
const NAV_MARK = '<!-- site-nav -->';
