import type { Container } from 'pixi.js';
import { expect, it } from 'vitest';
import { pixiTest } from 'v-snap/pixi';
import { createHeadlessAudio90 } from 'audio90/headless';
import { advanceTime, refreshView } from '@mvtjs/pixi';
import { destroyAndFindLeaks } from '@mvtjs/pixi-3d';
import { createArcadeControls } from '@mvtjs/game-kit/input';
import { createMouseCapture } from '@mvtjs/site-kit/showcase';
import { createRandom } from '@mvtjs/game-kit/random';
import type { ArtworkSession, VisitorPlace } from '../../artworks';
import { EAST, FIRST_FLOOR, GALLERIES, HUNG_ARTWORKS, type HungArtwork, NORTH, STEP_MS } from '../../data';
import { createLinkCopier, createMuseumModel, type MuseumModel } from '../../models';
import { MuseumView, SCREEN_HEIGHT, SCREEN_WIDTH } from '../museum-view';

/** The whole museum takes far longer to draw than one artwork does, and CI draws it without a graphics card. On CI's Mac, the slowest picture took 67 s. */
const WHOLE_MUSEUM = { width: SCREEN_WIDTH, height: SCREEN_HEIGHT, timeout: 120_000 };

// From under the balcony, with the spheres that hang from the glass roof, the two curved flights, and the doorway to the Night Room between them.
// The artworks in the rooms around it are out of sight from here, so the test doesn't start them. Drawing them all would make it too slow for CI
pixiTest('in the atrium', WHOLE_MUSEUM, () => createMuseumAt({ x: 0, z: 9.4, floor: 0, heading: NORTH }, { hasArtworks: false }));

// On the way to Mathematics, where the corridor bends, with a real work on the wall, and its credit under its label
pixiTest('in the corridor', WHOLE_MUSEUM, () => createMuseumAt({ x: 15.4, z: -0.9, floor: 0, heading: EAST + 0.35 }));

// The gallery, as the map leaves the visitor in it, with artworks on three walls
pixiTest('in the gallery', WHOLE_MUSEUM, () => createMuseumAt(arriveAt('Chaos')));

// The dark gallery, which its pictures light, with the polished floor that reflects them
pixiTest('in the Night Room', WHOLE_MUSEUM, () => createMuseumAt(arriveAt('Night Room')));

// A closer look at an artwork, with its label and its controls beside it
pixiTest('stepped up to an artwork', WHOLE_MUSEUM, () => {
    const { area } = findArtwork('snowflake');
    return createMuseumAt({ x: area.x + area.normalX * 1.7, z: area.z + area.normalZ * 1.7, floor: 0, heading: Math.atan2(-area.normalZ, -area.normalX) }, { isSteppedUp: true });
});

// Leaving the museum destroys its view, which must free every geometry, material and texture that it made
it('frees every resource that its 3D views made when it is destroyed', async () => {
    const view = await createMuseumAt({ x: -6.5, z: 4, floor: FIRST_FLOOR, heading: EAST });
    expect(destroyAndFindLeaks(view)).toEqual([]);
});

it('destroys the view of an artwork that the visitor has left behind, and shows the one that takes its place', async () => {
    const { index } = findArtwork('snowflake');
    const model = createMuseumModel({ start: GALLERIES[0].arrival });
    const sessions = await startArtworks(model);
    const [first, second] = [await startArtwork(index, model), await startArtwork(index, model)];
    let session: ArtworkSession | undefined = first;
    const view = createView(model, (each) => (each === index ? session : sessions[each]));
    refreshView(view);
    expect(first.view.parent).not.toBeNull();

    session = undefined;
    refreshView(view);
    expect(first.view.destroyed).toBe(true);

    session = second;
    refreshView(view);
    expect(second.view.parent).not.toBeNull();
    expect(destroyAndFindLeaks(view)).toEqual([]);
    expect(second.view.destroyed).toBe(true);
});

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

async function createMuseumAt(start: VisitorPlace, { isSteppedUp = false, hasArtworks = true } = {}): Promise<Container> {
    const model = createMuseumModel({ start });
    const sessions = hasArtworks ? await startArtworks(model) : [];
    if (isSteppedUp) model.stepUp();
    const view = createView(model, (index) => sessions[index]);
    await advanceTime(isSteppedUp ? STEP_MS + 50 : 0, model, view);
    return view;
}

function createView(model: MuseumModel, sessionAt: (index: number) => ArtworkSession | undefined): Container {
    return MuseumView({
        model, sessionAt, linkCopier: createLinkCopier({ linkTo: () => '' }), music: createHeadlessAudio90(), sfx: createHeadlessAudio90(), controls: createArcadeControls(), mouseCapture: createMouseCapture(), viewWidth: () => SCREEN_WIDTH, pixelRatio: () => 1, pageScale: () => 1,
        // Scene3DView reads the shaders from a private cache of PixiJS 3D's. If a new version moves it, the museum still opens, only slowly, so this is the only sign
        prepareShaders: (programs) => {
            if (programs.length === 0) throw new Error('Scene3DView found no shaders. Has PixiJS 3D moved its cache of them?');
            return () => true;
        },
    });
}

/** Starts every artwork in a room that the visitor can see, as the page does. Starting them all would take many times as long. */
function startArtworks(model: MuseumModel): Promise<(ArtworkSession | undefined)[]> {
    return Promise.all(HUNG_ARTWORKS.map(({ room }, index) => (model.isAnyRoomVisible([room]) ? startArtwork(index, model) : undefined)));
}

async function startArtwork(index: number, model: MuseumModel): Promise<ArtworkSession> {
    const random = createRandom({ seed: index + 1 });
    return (await HUNG_ARTWORKS[index].artwork.load())({ random, visit: model, shareModel: ({ create }) => create({ random }), playSound: () => {} });
}

function arriveAt(name: string): VisitorPlace {
    const gallery = GALLERIES.find((each) => each.name === name);
    if (gallery === undefined) throw new Error(`No gallery is called ${name}`);
    return gallery.arrival;
}

function findArtwork(id: string): HungArtwork {
    const hung = HUNG_ARTWORKS.find(({ artwork }) => artwork.id === id);
    if (hung === undefined) throw new Error(`No artwork is called ${id}`);
    return hung;
}
