import { resolve } from 'node:path';
import { constants, gzipSync } from 'node:zlib';
import { type Plugin, runnerImport } from 'vite';

// ---------------------------------------------------------------------------
// Plugin
// ---------------------------------------------------------------------------

/**
 * Works out the soft shade in the corners of the museum's building as the
 * museum is built, and adds it to the build as a file, which the page starts
 * to download with its code. Working it out takes a phone several seconds,
 * and it's the same for every visitor. The dev server leaves it out, so the
 * page works the shade out itself there, and a change to the building always
 * shows.
 */
export function buildingShadesPlugin(): Plugin {
    let isForServer = false;
    let fileName = '';
    let base = '/';
    return {
        name: 'building-shades',
        apply: 'build',
        configResolved(config) {
            base = config.base;
            isForServer = Boolean(config.build.ssr);
        },
        async buildStart() {
            if (isForServer) return;
            const { module } = await runnerImport<BuildingPartsModule>(BUILDING_PARTS, {
                root: PACKAGE_ROOT,
                configFile: false,
                logLevel: 'error',
                plugins: [emptyStylesPlugin()],
                // `inline` is where `runnerImport` runs the module. The libraries come from their source, since they may not be built yet
                environments: { inline: { resolve: { conditions: ['@mvtjs/source'], noExternal: [/^@mvtjs\//, 'audio90'] } } },
            });
            // GitHub Pages sends only some kinds of file compressed, so this one is compressed here
            const source = gzipSync(module.measureBuildingShades(), { level: constants.Z_BEST_COMPRESSION });
            // eslint-disable-next-line @mvtjs/no-this -- a plugin's hook reaches the build through its context, `this`
            const file = this.emitFile({ type: 'asset', name: 'building-shades.bin', source });
            // eslint-disable-next-line @mvtjs/no-this -- as above
            fileName = this.getFileName(file);
        },
        transformIndexHtml() {
            return [{ tag: 'link', attrs: { id: 'building-shades', rel: 'preload', as: 'fetch', crossorigin: 'anonymous', href: base + fileName }, injectTo: 'head' }];
        },
    };
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

interface BuildingPartsModule {
    readonly measureBuildingShades: () => Uint8Array;
}

/** Replaces each stylesheet with an empty module. What the building's parts import brings some with it, and only a page has a use for them. */
function emptyStylesPlugin(): Plugin {
    return {
        name: 'empty-styles',
        enforce: 'pre',
        resolveId: (id) => (id.endsWith('.css') ? EMPTY_MODULE : undefined),
        load: (id) => (id === EMPTY_MODULE ? '' : undefined),
    };
}

/** An id that starts with a zero byte is one that other plugins leave alone. */
const EMPTY_MODULE = '\0empty-styles';
const PACKAGE_ROOT = resolve(import.meta.dirname, '..');
const BUILDING_PARTS = resolve(PACKAGE_ROOT, 'src', 'views', 'building-parts.ts');
