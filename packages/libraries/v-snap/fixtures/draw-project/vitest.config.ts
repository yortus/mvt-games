// A repository's config, whose vsnap() call covers a package that has a Vite
// config of its own, as in a monorepo. The unit tests' project would fail
// if the draw command started it.
import { defineConfig } from 'vitest/config';
import { vsnap } from 'v-snap/vitest';

export default defineConfig({
    plugins: [
        vsnap({ root: 'packages/badge', viteConfig: './vite.config.ts', name: 'visual-badge' }),
        vsnap({ root: 'packages', name: 'visual-packages' }),
    ],
    test: {
        projects: [{ extends: './missing.config.ts', test: { name: 'unit' } }],
    },
});
