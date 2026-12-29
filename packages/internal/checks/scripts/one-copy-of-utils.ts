// Checks that the built site holds one copy of @mvtjs/utils: one in each
// site's JavaScript (the arcade's, the demos', the puzzles'), and one each in
// the playground's and the museum's. A second copy throws as it loads, so a
// build with two would ship a page that fails for every visitor. Vite's dev
// server and its build resolve packages differently, so a duplicate can
// appear in the build alone, with nothing seen in development. This repo's
// site is the nearest thing to a real project that
// uses the packages, so it is checked as it is deployed.
//
// It counts the key every copy records itself under, `mvtjs:copies`, which
// copies before 0.5 use too, across the emitted JavaScript in `dist/`.
// `npm run build` runs it after building the sites, the playground and the
// museum; `npm run check:one-copy-of-utils` runs it alone, once they are
// built.
//
// Given a folder, it checks that folder alone, as one build: a standalone
// game's `dist/`, say, which `npm run build:game` checks this way.
// `npm run check:one-copy-of-utils -- <folder>` takes the folder relative to
// where you run it.

import { readdirSync, readFileSync } from 'node:fs';
import { join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import process from 'node:process';

// ---------------------------------------------------------------------------
// Run
// ---------------------------------------------------------------------------

/** What each copy's guard writes once, and no other module does. */
const MARKER = 'mvtjs:copies';

// npm runs this in the checks' own folder, and says where it was run from
const runFrom = process.env.INIT_CWD ?? process.cwd();
const folder = process.argv[2] === undefined ? undefined : resolve(runFrom, process.argv[2]);
const dist = folder ?? fileURLToPath(new URL('../../../../dist/', import.meta.url));
const sites: readonly { readonly name: string; readonly dir: string; readonly skip: readonly string[] }[] = [
    // Each is built into a folder of its own in `dist/`
    { name: 'the arcade', dir: join(dist, 'arcade'), skip: [] },
    { name: 'the demos', dir: join(dist, 'demos'), skip: [] },
    { name: 'the puzzles', dir: join(dist, 'puzzles'), skip: [] },
    { name: 'the playground', dir: join(dist, 'playground'), skip: [] },
    { name: 'the museum', dir: join(dist, 'museum'), skip: [] },
];
const builds = folder === undefined ? sites : [{ name: relative(runFrom, folder).split(sep).join('/') || folder, dir: folder, skip: [] }];

const problems: string[] = [];
for (const site of builds) {
    const holders: string[] = [];
    let count = 0;
    for (const file of listScripts(site.dir, site.skip)) {
        const found = readFileSync(file, 'utf8').split(MARKER).length - 1;
        if (found === 0) continue;
        count += found;
        holders.push(`${relative(dist, file).split(sep).join('/')} (${found})`);
    }
    if (count !== 1) problems.push(`${site.name} holds ${count} copies of @mvtjs/utils, not 1: ${holders.join(', ') || 'none found'}`);
    else console.log(`${site.name}: one copy of @mvtjs/utils, in ${holders[0]}`);
}

if (problems.length > 0) {
    for (const problem of problems) console.error(`One copy of @mvtjs/utils: ${problem}`);
    const buildFirst = folder === undefined ? 'Build the site first (`npm run build`).' : 'Build it first.';
    console.error(`${buildFirst} Two copies throw as the page loads: see "Keep one copy" in @mvtjs/utils's README.`);
    process.exit(1);
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** Every `.js` file under `dir`, leaving out the folders at its top named in `skip`. */
function listScripts(dir: string, skip: readonly string[]): string[] {
    const files: string[] = [];
    let entries;
    try {
        entries = readdirSync(dir, { withFileTypes: true, recursive: true });
    }
    catch {
        return files;
    }
    for (const entry of entries) {
        if (!entry.isFile() || !entry.name.endsWith('.js')) continue;
        const path = join(entry.parentPath, entry.name);
        const top = path.slice(dir.length).split(/[\\/]/).find((step) => step !== '');
        if (top !== undefined && skip.includes(top)) continue;
        files.push(path);
    }
    return files;
}
