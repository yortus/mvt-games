import type { Container } from 'pixi.js';
import { expect, it } from 'vitest';
import { canvasTest } from 'v-snap';
import { createHeadlessAudio90 } from 'audio90/headless';
import { advanceTime, refreshView } from '@mvtjs/pixi';
import { destroyAndFindLeaks } from '@mvtjs/pixi-3d';
import { createArcadeControls } from '@mvtjs/game-kit/input';
import { createMouseCapture } from '@mvtjs/site-kit/showcase';
import { createRandom } from '@mvtjs/game-kit/random';
import type { ArtworkSession, VisitorPlace } from '../../artworks';
import { EAST, FIRST_FLOOR, GALLERIES, HUNG_ARTWORKS, type HungArtwork, NORTH, STEP_MS, WEST } from '../../data';
import { createMuseumModel, type MuseumModel } from '../../models';
import { MuseumView, SCREEN_HEIGHT, SCREEN_WIDTH } from '../museum-view';

const SIZE = { width: SCREEN_WIDTH, height: SCREEN_HEIGHT };

// From under the balcony, with the sun through the glass roof, the staircase, and the doorway to the Night Room past it, on the left
canvasTest('in the atrium', SIZE, () => createMuseumAt({ x: 0, z: 9.4, floor: 0, heading: NORTH }));

// In through the doorway from the atrium, with the windows on one side, and the two sculptures ahead
canvasTest('in the corridor', SIZE, () => createMuseumAt({ x: -7.2, z: 2, floor: 0, heading: WEST }));

// The gallery, as the map leaves the visitor in it, with artworks on three walls
canvasTest('in the gallery', SIZE, () => createMuseumAt(GALLERIES[0].arrival));

// The dark gallery, which its pictures light, with the polished floor that reflects them
canvasTest('in the Night Room', SIZE, () => createMuseumAt({ x: 4.5, z: -18.1, floor: 0, heading: WEST }));

// A closer look at an artwork, with its label and its controls beside it
canvasTest('stepped up to an artwork', SIZE, () => {
    const { area } = findArtwork('snowflake');
    return createMuseumAt({ x: area.x + area.normalX * 1.7, z: area.z + area.normalZ * 1.7, floor: 0, heading: Math.atan2(-area.normalZ, -area.normalX) }, true);
});

// Leaving the museum destroys its view, which must free every geometry, material and texture that it made
it('frees every resource that its 3D views made when it is destroyed', async () => {
    const view = await createMuseumAt({ x: -6.5, z: 4, floor: FIRST_FLOOR, heading: EAST });
    expect(destroyAndFindLeaks(view)).toEqual([]);
});

it('destroys the view of an artwork that the visitor has left behind, and shows the one that takes its place', async () => {
    const { index } = findArtwork('snowflake');
    const sessions = await startArtworks(createMuseumModel());
    const [first, second] = [sessions[index], (await startArtworks(createMuseumModel()))[index]];
    let session: ArtworkSession | undefined = first;
    const model = createMuseumModel({ start: GALLERIES[0].arrival });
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

async function createMuseumAt(start: VisitorPlace, isSteppedUp = false): Promise<Container> {
    const model = createMuseumModel({ start });
    const sessions = await startArtworks(model);
    if (isSteppedUp) model.stepUp();
    const view = createView(model, (index) => sessions[index]);
    await advanceTime(isSteppedUp ? STEP_MS + 50 : 0, model, view);
    return view;
}

function createView(model: MuseumModel, sessionAt: (index: number) => ArtworkSession | undefined): Container {
    return MuseumView({
        model, sessionAt, music: createHeadlessAudio90(), sfx: createHeadlessAudio90(), controls: createArcadeControls(), mouseCapture: createMouseCapture(), viewWidth: () => SCREEN_WIDTH,
    });
}

/** Starts every artwork. */
function startArtworks(model: MuseumModel): Promise<ArtworkSession[]> {
    return Promise.all(HUNG_ARTWORKS.map(async ({ artwork }, index) => {
        const random = createRandom({ seed: index + 1 });
        return (await artwork.load())({ random, visit: model, shareModel: ({ create }) => create({ random }) });
    }));
}

function findArtwork(id: string): HungArtwork {
    const hung = HUNG_ARTWORKS.find(({ artwork }) => artwork.id === id);
    if (hung === undefined) throw new Error(`No artwork is called ${id}`);
    return hung;
}
