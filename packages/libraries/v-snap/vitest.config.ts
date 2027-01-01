import { resolve } from 'node:path';
import { configDefaults, defineConfig } from 'vitest/config';
import { vsnapProjects } from 'v-snap/vitest';

// v-snap's own tests: its unit tests in Node, the vsnap() plugin's tests, the
// draw command's tests, the tests of which references a run keeps, its visual
// tests and calibration set, and the fixture project. The plugin's tests, the
// command's and the references' each run Vitest on a project of their own,
// which starts a browser. So they are left out of the unit tests, which run
// without a browser installed. The fixture's reference images are named without their
// test file's stem, so each one belongs to its folder, not to one file. The
// visual tests draw canvas text in fonts that they register, from the
// fixtures: a family of their own, and a font for monospace, which no other
// test asks for. `npm test` runs them all.
const visual = vsnapProjects({
    root: import.meta.dirname,
    exclude: ['fixtures/**'],
    fonts: {
        'Fixture Mono': ['fixtures/fonts/fixture-mono-regular.otf', 'fixtures/fonts/fixture-mono-bold.woff'],
        'monospace': 'fixtures/fonts/fixture-sans-regular.otf',
    },
});
const fixture = vsnapProjects({
    name: 'visual-fixture',
    root: resolve(import.meta.dirname, 'fixtures/visual-tests-folders'),
    referencePath: '{testFileDir}/{imageName}.png',
});

export default defineConfig({
    test: {
        projects: [
            {
                test: {
                    name: 'unit',
                    include: ['src/**/*.test.ts'],
                    exclude: [...configDefaults.exclude, '**/visual-tests/**'],
                },
            },
            { test: { name: 'plugin', include: ['fixtures/plugin-project.test.ts'] } },
            { test: { name: 'draw', include: ['fixtures/draw-project.test.ts'] } },
            { test: { name: 'references', include: ['fixtures/kept-references.test.ts'] } },
            ...visual,
            ...fixture,
        ],
    },
});
