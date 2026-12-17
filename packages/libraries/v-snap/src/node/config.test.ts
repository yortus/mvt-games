import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { configDefaults, type Plugin } from 'vitest/config';
import { vsnapProjects } from './config.ts';
import { forgetVsnapCalls } from './test-files.ts';

const root = mkdtempSync(join(tmpdir(), 'vsnap-config-'));
afterAll(() => rmSync(root, { recursive: true, force: true }));
mkdirSync(join(root, 'src', 'visual-tests'), { recursive: true });
writeFileSync(join(root, 'src', 'visual-tests', 'menu.test.ts'), '');

describe('vsnapProjects', () => {
    // Each test's call claims the one test file afresh.
    beforeEach(forgetVsnapCalls);

    it('makes one project, with the name it is given, and none without any test files', () => {
        expect(vsnapProjects({ name: 'one', root }).map((p) => p.test?.name)).toEqual(['one']);
        expect(vsnapProjects({ name: 'empty', root, include: ['nowhere/*.test.ts'] })).toEqual([]);
    });

    it('gives each project its own files, setup files and browser back, in place of those of the config it inherits, and keeps the rest', () => {
        const [project] = vsnapProjects({ name: 'own-settings', root });
        const plugin = (project.plugins as Plugin[]).find((p) => p.name === 'v-snap:own-settings');
        const alias = [{ find: 'lib', replacement: './lib' }];
        // What Vite makes of the project and the config's test block together: lists joined, objects merged.
        const test: Record<string, unknown> = {
            include: ['src/**/*.test.ts', ...(project.test?.include ?? [])],
            exclude: ['legacy/**'],
            setupFiles: ['./unit-setup.ts', ...(project.test?.setupFiles as string[])],
            environment: 'jsdom',
            environmentOptions: { jsdom: {} },
            browser: { instances: [{ browser: 'firefox' }, { browser: 'chromium' }] },
            alias,
        };
        (plugin?.configResolved as (config: unknown) => void)({ test });
        expect(test.include).toEqual(project.test?.include);
        expect(test.exclude).toEqual(configDefaults.exclude);
        expect(test.setupFiles).toEqual(project.test?.setupFiles);
        expect(test.browser).toBe(project.test?.browser);
        expect(test).not.toHaveProperty('environment');
        expect(test).not.toHaveProperty('environmentOptions');
        expect(test.alias).toBe(alias);
    });

    // A font outside the workspace is served only if its folder is allowed.
    // Setting server.fs.allow in the config would replace Vite's own folders,
    // so the folder is added to the resolved list instead.
    it("lets the page fetch the project's fonts, keeping the folders Vite allows", () => {
        const font = resolve(import.meta.dirname, '..', '..', 'fixtures', 'fonts', 'fixture-mono-regular.otf');
        const [project] = vsnapProjects({ name: 'fonts', root, fonts: { Mono: font } });
        expect(project.test?.provide?.vsnapFonts?.map((f) => f.family)).toEqual(['Mono']);
        const plugin = (project.plugins as Plugin[]).find((p) => p.name === 'v-snap:font-folders');
        const resolved = { server: { fs: { allow: ['/workspace'] } } };
        (plugin?.configResolved as (config: unknown) => void)(resolved);
        expect(resolved.server.fs.allow).toEqual(['/workspace', dirname(font).replaceAll('\\', '/')]);
    });
});
