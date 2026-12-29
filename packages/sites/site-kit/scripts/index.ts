// What the sites use from the kit's scripts: the Vite config each site's
// vite.config.ts exports, the plugins in it, and the size of a link preview's
// picture. The other files here are scripts that run on their own.
export { defineSiteConfig, type SiteConfigOptions } from './define-site-config.ts';
export { SHARE_IMAGE_HEIGHT, SHARE_IMAGE_WIDTH } from './share-image.ts';
export { entryFactsPlugin } from './vite-plugin-entry-facts.ts';
export { entryPagesPlugin } from './vite-plugin-entry-pages.ts';
