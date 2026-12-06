/**
 * Reads the list of pages that a standalone game's deploy builds, and
 * refuses a list that would publish the game before its release.
 *
 * A game's repo serves its Pages at `/<repo>/`, a path anyone can guess
 * from the repo's name. So until the game is released, it deploys only to
 * pages below that path, such as `/<repo>/demo/`, and nothing is served at
 * `/<repo>/` itself. Each page keeps the visitor's saves under a storage
 * prefix of its own, so a test page never touches another page's saves, or
 * the released game's.
 */

// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

/** One page of a game's deploy. */
export interface GamePage {
    /** Where the page goes, below the repo's own path, ending in a slash: `demo/`, say. Empty for the repo's own path. */
    readonly path: string;
    /** The page's Vite base: `/<repo>/<path>`. */
    readonly base: string;
    /** What the page's keys in the visitor's browser storage start with. */
    readonly storagePrefix: string;
    /** Whether search engines may list the page. Only a released game's own page is listed. */
    readonly isListed: boolean;
}

// ---------------------------------------------------------------------------
// Options
// ---------------------------------------------------------------------------

export interface GamePagesOptions {
    /** The game repo's name, which is its Pages' path. */
    readonly repo: string;
    /** Whether this deploy releases the game, at the repo's own path. */
    readonly isRelease: boolean;
}

// ---------------------------------------------------------------------------
// Factory
// ---------------------------------------------------------------------------

/**
 * Reads `json`, a list such as `[{ "path": "demo/", "storagePrefix": "mygame-demo:" }]`,
 * as a game's deploy writes it. Throws, saying what's wrong, if the list
 * isn't one, or if it would publish the game early: a page at the repo's own
 * path without `isRelease`, or a page below it without a storage prefix of
 * its own.
 */
export function parseGamePages(json: string, options: GamePagesOptions): GamePage[] {
    const { repo, isRelease } = options;
    let list: unknown;
    try {
        list = JSON.parse(json);
    }
    catch {
        throw new Error(`The pages aren't JSON: ${json}`);
    }
    if (!Array.isArray(list) || list.length === 0) throw new Error('The pages are a list of one page or more, such as [{ "path": "demo/", "storagePrefix": "mygame-demo:" }]');

    const pages: GamePage[] = [];
    for (const item of list as unknown[]) {
        const { path, storagePrefix } = (typeof item === 'object' && item !== null ? item : {}) as Record<string, unknown>;
        if (typeof path !== 'string' || !PATH_PATTERN.test(path)) {
            throw new Error(`A page's path is a path below /${repo}/, in lower-kebab-case, ending in a slash, such as "demo/", or "" for /${repo}/ itself. This one is ${JSON.stringify(path)}`);
        }
        if (typeof storagePrefix !== 'string') throw new Error(`The page at ${path || '/'} needs a storagePrefix`);
        if (path === '' && !isRelease) {
            throw new Error(`The page at /${repo}/ itself would publish the game, so it needs a release. Until then, deploy below it, such as at /${repo}/demo/`);
        }
        if (path !== '' && storagePrefix === '') {
            throw new Error(`The page at /${repo}/${path} needs a storagePrefix of its own, so that it keeps clear of the released game's saves`);
        }
        if (pages.some((page) => page.path === path)) throw new Error(`Two pages are at /${repo}/${path}`);
        if (storagePrefix !== '' && pages.some((page) => page.storagePrefix === storagePrefix)) {
            throw new Error(`Two pages share the storagePrefix ${storagePrefix}, so they would share the visitor's saves`);
        }
        pages.push({ path, base: `/${repo}/${path}`, storagePrefix, isListed: isRelease && path === '' });
    }
    return pages;
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** Empty, or folders in lower-kebab-case, each ending in a slash. So a path can't climb out with `..`. */
const PATH_PATTERN = /^([a-z0-9][a-z0-9-]*\/)*$/;
