import type { Plugin } from 'vitepress';

// ---------------------------------------------------------------------------
// Plugin
// ---------------------------------------------------------------------------

/**
 * Makes the dev server build the search index when the search box first
 * opens, instead of as the server starts.
 *
 * VitePress's local search renders every page of the book to build its
 * index. That takes a few seconds, and in development VitePress does it as
 * its server starts. The rendering holds up Node's whole event loop, so `npm
 * run dev` couldn't serve any site until it finished. The search box loads
 * the index only when it opens, so this plugin builds the index then instead.
 * The first search after the server starts waits a few seconds for it. A
 * build is unchanged.
 *
 * It wraps VitePress's own search plugin, which it finds by name. If a later
 * VitePress renames that plugin, the index is built as the server starts
 * again, which is slower but still works.
 */
export function deferSearchIndexPlugin(): Plugin {
    /** Builds the index, once the server has started. */
    let buildIndex: (() => Promise<void>) | undefined;
    /** Settles once the index is built, after the search box first opens. */
    let indexing: Promise<void> | undefined;
    return {
        name: 'defer-search-index',
        apply: 'serve',
        // Runs its `load` before VitePress's search plugin loads the index
        enforce: 'pre',
        configResolved(config) {
            // VitePress makes a new server, and a new search plugin, when its config changes
            buildIndex = undefined;
            indexing = undefined;
            const search = config.plugins.find((plugin) => plugin.name === SEARCH_PLUGIN_NAME);
            const configureServer = search?.configureServer;
            const handleHotUpdate = search?.handleHotUpdate;
            if (search === undefined || typeof configureServer !== 'function' || typeof handleHotUpdate !== 'function') return;

            // VitePress's own hook keeps the server, for sending the index
            // again as pages change, then builds the index. This calls it
            // when the search box first opens
            search.configureServer = (server) => {
                buildIndex = async () => {
                    await configureServer(server);
                };
            };
            // Before the index is built, an edited page isn't indexed on its
            // own. Building the index reads every page as it is by then
            search.handleHotUpdate = (context) => (indexing === undefined ? undefined : handleHotUpdate(context));
        },
        async load(id) {
            if (id.startsWith(SEARCH_INDEX_PATH) && buildIndex !== undefined) await (indexing ??= buildIndex());
            // VitePress's search plugin loads the module itself
            return undefined;
        },
    };
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** VitePress's local search plugin's name. */
const SEARCH_PLUGIN_NAME = 'vitepress:local-search';

/** The path of the module that the search box imports for the index, which each language's own module's path starts with. */
const SEARCH_INDEX_PATH = '/@localSearchIndex';
