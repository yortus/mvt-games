import { resolve } from 'node:path';
import { configDefaults, defineConfig } from 'vitest/config';
import { vsnapProjects } from 'v-snap/vitest';

// v-snap's own tests: its unit tests in Node, the vsnap() plugin's tests, the
// draw command's tests, the tests of which references a run keeps and of
// the sheets of the images that it changed, the tests
// of which browser a project draws with, the upgrade-browser command's tests,
// its visual tests and calibration set, and the fixture project. The plugin's
// tests, the commands', the references' and the browsers' each run Vitest on
// projects of their own, which start browsers. The browsers' tests also run the visual
// tests again in each of the other browsers that v-snap supports. That run
// goes on beside this one, so its projects have names of their own, and so
// separate caches. So they are left out of the unit tests, which run
// without a browser installed. The fixture's reference images are named without their
// test file's stem, so each one belongs to its folder, not to one file. The
// visual tests draw canvas text in fonts that they register, from the
// fixtures: two families of their own, and a font for monospace, which no
// other test asks for. `npm test` runs them all.
const suffix = process.env.VSNAP_BROWSER === undefined ? '' : `-${process.env.VSNAP_BROWSER.split('.')[0]}`;
const visual = vsnapProjects({
    name: `visual${suffix}`,
    root: import.meta.dirname,
    exclude: ['fixtures/**'],
    fonts: {
        'Fixture Mono': ['fixtures/fonts/fixture-mono-regular.otf', 'fixtures/fonts/fixture-mono-bold.woff'],
        'Fixture Flex': 'fixtures/fonts/fixture-flex-variable.woff2',
        'monospace': 'fixtures/fonts/fixture-sans-regular.otf',
    },
});
const fixture = vsnapProjects({
    name: `visual-fixture${suffix}`,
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
            { test: { name: 'references', include: ['fixtures/kept-references.test.ts', 'fixtures/changed-images.test.ts'] } },
            { test: { name: 'browsers', include: ['fixtures/browsers.test.ts'] } },
            { test: { name: 'upgrade', include: ['fixtures/upgrade-project.test.ts'] } },
            ...visual,
            ...fixture,
        ],
    },
});
