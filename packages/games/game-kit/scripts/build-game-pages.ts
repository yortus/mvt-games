/**
 * Builds every page of a standalone game's deploy into one folder, laid out
 * as the game repo's Pages site: each page in the folder of its path, such
 * as `demo/`. `deploy-proprietary-game.yml` runs it, then deploys the folder.
 *
 * Usage:  GAME_REPO=<owner>/<repo> GAME_PAGES='[{ "path": "demo/", "storagePrefix": "mygame-demo:" }]' \
 *             npx tsx packages/games/game-kit/scripts/build-game-pages.ts <id> <out-folder>
 *
 * Set `GAME_RELEASE=true` to release the game, which allows a page at the
 * repo's own path. Each page is built with `npm run build:game`'s steps,
 * for its own base and storage prefix. Every page but a released game's own
 * asks search engines to leave it out (`noindex`), so a test page never turns
 * up in a search.
 */

import { spawnSync } from 'node:child_process';
import { cpSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import process from 'node:process';
import { findGameDir } from './find-game-dirs.ts';
import { type GamePage, parseGamePages } from './parse-game-pages.ts';

const BUILD_GAME = join(import.meta.dirname, 'build-game.ts');
const USAGE = 'Usage: GAME_REPO=<owner>/<repo> GAME_PAGES=<json> npx tsx packages/games/game-kit/scripts/build-game-pages.ts <id> <out-folder>';

const [id, out] = process.argv.slice(2);
let pages: GamePage[];
let dir: string;
try {
    if (out === undefined) throw new Error(USAGE);
    dir = findGameDir(id);
    // The repo's name, without its owner
    const repo = (process.env.GAME_REPO ?? '').split('/').at(-1) ?? '';
    if (repo === '') throw new Error(`GAME_REPO isn't set. ${USAGE}`);
    pages = parseGamePages(process.env.GAME_PAGES ?? '', { repo, isRelease: process.env.GAME_RELEASE === 'true' });
}
catch (error) {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
}

const site = resolve(out);
rmSync(site, { recursive: true, force: true });
for (const page of pages) {
    console.log(`\nBuilding ${id} for ${page.base}, with the storage prefix "${page.storagePrefix}"`);
    const result = spawnSync(process.execPath, [BUILD_GAME, id], {
        stdio: 'inherit',
        env: { ...process.env, GAME_BASE_URL: page.base, VITE_STORAGE_PREFIX: page.storagePrefix },
    });
    if (result.status !== 0) process.exit(result.status ?? 1);
    // Marked in the build, before it joins the site, where it might hold another page
    if (!page.isListed) markNoindex(join(dir, 'dist'));
    const pageDir = join(site, page.path);
    mkdirSync(pageDir, { recursive: true });
    cpSync(join(dir, 'dist'), pageDir, { recursive: true });
}
console.log(`\nThe site is in ${site}: ${pages.map((page) => page.base).join(', ')}`);

/** Adds `noindex` to each HTML page in `folder`, so search engines leave it out. */
function markNoindex(folder: string): void {
    for (const entry of readdirSync(folder, { recursive: true, withFileTypes: true })) {
        if (!entry.isFile() || !entry.name.endsWith('.html')) continue;
        const file = join(entry.parentPath, entry.name);
        const html = readFileSync(file, 'utf8');
        if (!html.includes('<head>')) throw new Error(`${file} has no <head> to mark noindex`);
        writeFileSync(file, html.replace('<head>', '<head><meta name="robots" content="noindex">'));
    }
}
