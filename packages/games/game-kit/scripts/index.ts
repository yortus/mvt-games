// What a Vite config uses from the kit's scripts: the config a standalone
// game exports, the base a site's config builds on, and the plugins in them.
// The other files here are scripts that run on their own, such as
// `generate-textures.ts`.
export { type BaseViteConfig, type BaseViteConfigOptions, createBaseViteConfig } from './base-vite-config.ts';
export { defineGameConfig, type GameConfigOptions } from './define-game-config.ts';
export { dataFilesPlugin, type DataFilesOptions } from './vite-plugin-data-files.ts';
export { spritesheetPlugin } from './vite-plugin-spritesheet.ts';
