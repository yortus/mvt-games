import { describe, expect, it } from 'vitest';
import { parseGamePages } from './parse-game-pages.ts';

const TEST_DEPLOY = { repo: 'my-game', isRelease: false };
const RELEASE = { repo: 'my-game', isRelease: true };

describe('parseGamePages', () => {
    it('reads a test page below the repo\'s path, unlisted', () => {
        const pages = parseGamePages('[{ "path": "demo/", "storagePrefix": "my-game-demo:" }]', TEST_DEPLOY);

        expect(pages).toEqual([{ path: 'demo/', base: '/my-game/demo/', storagePrefix: 'my-game-demo:', isListed: false }]);
    });

    it('refuses the repo\'s own path until the game is released', () => {
        const json = '[{ "path": "", "storagePrefix": "" }, { "path": "test/", "storagePrefix": "t:" }]';

        expect(() => parseGamePages(json, TEST_DEPLOY)).toThrow(/needs a release/);
        expect(parseGamePages(json, RELEASE).map((page) => page.isListed)).toEqual([true, false]);
    });

    it('refuses a path that could climb out of the repo\'s, or that names no folder', () => {
        for (const path of ['../other/', '/demo/', 'demo', 'demo/../../', 'Demo/', '.hidden/']) {
            expect(() => parseGamePages(JSON.stringify([{ path, storagePrefix: 'p:' }]), TEST_DEPLOY), path).toThrow(/A page's path/);
        }
    });

    it('refuses a test page that would share the visitor\'s saves with another page', () => {
        expect(() => parseGamePages('[{ "path": "demo/", "storagePrefix": "" }]', RELEASE)).toThrow(/of its own/);
        expect(() => parseGamePages('[{ "path": "a/", "storagePrefix": "p:" }, { "path": "b/", "storagePrefix": "p:" }]', TEST_DEPLOY)).toThrow(/share/);
    });

    it('refuses what isn\'t a list of pages', () => {
        for (const json of ['', '{}', '[]', '[{ "path": "demo/" }]', '["demo/"]']) {
            expect(() => parseGamePages(json, TEST_DEPLOY), json).toThrow();
        }
    });
});
