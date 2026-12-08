import { resolve } from 'node:path';
import { configDefaults, defineConfig } from 'vitest/config';
import { vsnapProjects } from 'v-snap/vitest';

// v-snap's own tests: its unit tests in Node, the vsnap() plugin's tests, the
// browser launcher's test on macOS, its visual tests and calibration set,
// and the fixture project. The plugin's tests run Vitest on a fixture of
// their own, which starts a browser, and the launcher's test starts one
// itself. So both are left out of the unit tests, which run without a
// browser installed. The fixture's reference images are named without their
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
                    include: ['src/**/*.test.ts', 'scripts/**/*.test.ts'],
                    exclude: [...configDefaults.exclude, '**/visual-tests/**', '**/*.macos.test.ts'],
                },
            },
            { test: { name: 'plugin', include: ['fixtures/plugin-project.test.ts'] } },
            // Its one test is skipped on every system but macOS.
            { test: { name: 'launcher', include: ['src/**/*.macos.test.ts'] } },
            ...visual,
            ...fixture,
        ],
    },
});
