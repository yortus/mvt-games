import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import process from 'node:process';
import { defineConfig, type HtmlTagDescriptor, type Plugin } from 'vite';
import { MUSEUM_NAME } from '#museum-name';
import { createBaseViteConfig } from '@mvtjs/game-kit/vite';
import { buildingShadesPlugin } from '#building-shades-plugin';
import { SHARE_IMAGE_HEIGHT, SHARE_IMAGE_WIDTH } from '@mvtjs/site-kit/vite';

const REPO_ROOT = resolve(import.meta.dirname, '..', '..', '..');

/** Where the museum is served from the sites' root, and its folder in `dist/`. The initials of its name. */
const MUSEUM_PATH = 'molp/';

const DESCRIPTION = 'An online museum of computer art. Walk through eleven galleries of moving pictures inspired by mathematics, nature, painting, film and the way we see.';

/** What a link to the museum shows when it's shared: the Chaos gallery, 1200 by 630 pixels. */
const SHARE_IMAGE = 'share.jpg';

/**
 * Writes the museum's name into the page, and the tags that a link's preview
 * is made from, and adds the preview's picture to the build. A preview needs
 * full addresses. `SITE_ORIGIN` names the site's origin, such as
 * `https://example.com`. A build without one, for trying the site out,
 * writes the addresses from the site's root.
 */
function linkPreviewPlugin(): Plugin {
    let base = '/';
    return {
        name: 'link-preview',
        configResolved(config) {
            base = config.base;
        },
        transformIndexHtml() {
            const address = (process.env.SITE_ORIGIN ?? '') + base;
            return [
                { tag: 'title', children: MUSEUM_NAME, injectTo: 'head' },
                createMetaTag('name', 'description', DESCRIPTION),
                createMetaTag('name', 'twitter:card', 'summary_large_image'),
                createMetaTag('property', 'og:type', 'website'),
                createMetaTag('property', 'og:site_name', MUSEUM_NAME),
                createMetaTag('property', 'og:title', MUSEUM_NAME),
                createMetaTag('property', 'og:description', DESCRIPTION),
                createMetaTag('property', 'og:url', address),
                createMetaTag('property', 'og:image', address + SHARE_IMAGE),
                createMetaTag('property', 'og:image:width', String(SHARE_IMAGE_WIDTH)),
                createMetaTag('property', 'og:image:height', String(SHARE_IMAGE_HEIGHT)),
                createMetaTag('property', 'og:image:alt', 'A white gallery with a wooden floor, and bright fractals in frames on its walls'),
            ];
        },
        generateBundle() {
            // eslint-disable-next-line @mvtjs/no-this -- a plugin's hook reaches the build through its context, `this`
            this.emitFile({ type: 'asset', fileName: SHARE_IMAGE, source: readFileSync(resolve(import.meta.dirname, 'src', SHARE_IMAGE)) });
        },
    };
}

function createMetaTag(key: 'name' | 'property', name: string, content: string): HtmlTagDescriptor {
    return { tag: 'meta', attrs: { [key]: name, content }, injectTo: 'head' };
}

export default defineConfig(({ mode }) => {
    const config = createBaseViteConfig({ root: import.meta.dirname, mode });
    // Its real address is outside the sites' root, so the deploy sets it. The sites' navs read `MUSEUM_BASE` too
    const base = process.env.MUSEUM_BASE ?? (process.env.BASE_URL ?? '/') + MUSEUM_PATH;
    return {
        ...config,
        appType: 'mpa',
        base,
        plugins: [...config.plugins, linkPreviewPlugin(), buildingShadesPlugin()],
        cacheDir: resolve(REPO_ROOT, 'node_modules', '.vite', 'museum'),
        server: { open: base },
        build: {
            // After the arcade's build, which empties dist/
            outDir: resolve(REPO_ROOT, 'dist', MUSEUM_PATH),
            emptyOutDir: true,
        },
    };
});
