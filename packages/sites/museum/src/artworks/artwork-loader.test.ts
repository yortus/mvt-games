import { expect, it } from 'vitest';
import { Container } from 'pixi.js';
import { createRandom } from '@mvtjs/game-kit/random';
import type { Artwork, SharedModelSource } from './artwork';
import { createArtworkLoader, START_GAP_MS } from './artwork-loader';
import type { Visit } from './visit';

it('starts artworks one at a time as they are needed, and lets go of them when they are not', async () => {
    let areNeeded = false;
    let loadCount = 0;
    let updateCount = 0;
    let isReady = true;
    const artworks = ['one', 'two'].map((id): Artwork => ({
        id, title: id, description: '', width: 1, height: 1, costMs: 0, hasUsablePicture: false,
        load: async () => {
            loadCount++;
            const update = (): void => {
                updateCount++;
            };
            return () => ({ view: new Container(), controls: [], update });
        },
    }));
    const loader = createArtworkLoader({
        artworks,
        isNeeded: () => areNeeded,
        isRunning: (index) => index === 0,
        minFrameMs: () => 0,
        prepareView: () => () => isReady,
        createRandomFor: () => createRandom({ seed: 1 }),
        visit: {} as Visit, createSoundPlayerFor: () => () => {},
    });
    const countStarted = (): number => artworks.filter((_, index) => loader.sessionAt(index) !== undefined).length;

    loader.update(16);
    expect(loadCount).toBe(0);

    areNeeded = true;
    loader.update(16);
    await new Promise((resolve) => setTimeout(resolve));
    loader.update(16);
    expect(countStarted()).toBe(1);
    loader.update(16);
    expect(countStarted()).toBe(1);
    loader.update(START_GAP_MS);
    expect(countStarted()).toBe(2);
    // Only the first of them runs
    expect(updateCount).toBe(2);

    areNeeded = false;
    loader.update(16);
    areNeeded = true;
    isReady = false;
    loader.update(START_GAP_MS);
    loader.update(START_GAP_MS);
    // They've started, but nothing shows or runs them until they're ready to draw
    expect([countStarted(), updateCount]).toEqual([0, 2]);
    isReady = true;
    loader.update(16);
    expect([countStarted(), updateCount]).toEqual([2, 3]);

    areNeeded = false;
    loader.update(16);
    expect(countStarted()).toBe(0);
    areNeeded = true;
    await loader.loadNeeded();
    expect(countStarted()).toBe(2);
    expect(loadCount).toBe(2);
});

it('advances a model that artworks share once a frame, while any of them runs, and lets go of it with the last of them', async () => {
    let needed = [true, true];
    let running = [true, true];
    let createCount = 0;
    let updateCount = 0;
    const source: SharedModelSource = {
        id: 'shared',
        create: () => {
            createCount++;
            const update = (): void => {
                updateCount++;
            };
            return { update };
        },
    };
    const artworks = ['one', 'two'].map((id): Artwork => ({
        id, title: id, description: '', width: 1, height: 1, costMs: 0, hasUsablePicture: false,
        load: async () => ({ shareModel }) => {
            shareModel(source);
            return { view: new Container(), controls: [] };
        },
    }));
    const loader = createArtworkLoader({
        artworks, isNeeded: (index) => needed[index], isRunning: (index) => running[index], minFrameMs: () => 0, createRandomFor: () => createRandom({ seed: 1 }), visit: {} as Visit, createSoundPlayerFor: () => () => {},
    });
    await loader.loadNeeded();
    loader.update(16);
    running = [false, true];
    loader.update(16);
    running = [false, false];
    loader.update(16);
    expect([createCount, updateCount]).toEqual([1, 2]);

    needed = [false, true];
    loader.update(16);
    needed = [true, true];
    await loader.loadNeeded();
    expect(createCount).toBe(1);

    needed = [false, false];
    loader.update(16);
    needed = [true, true];
    await loader.loadNeeded();
    expect(createCount).toBe(2);
});
