import { expect, it } from 'vitest';
import { HUNG_ARTWORKS, REACH, WALK_SPEED } from '../data';
import { findViewingPlace } from './find-viewing-place';
import { createMuseumModel } from './museum-model';

it.each([
    ['in a window', undefined],
    ['on a phone held upright', 0.46],
])('stands the visitor clear of everything round them in front of each artwork, %s, and near enough to use one that fits in a window', (_, viewAspect) => {
    const wrong: string[] = [];
    const stepMs = 1;
    for (const hung of HUNG_ARTWORKS) {
        const { title } = hung.artwork;
        const place = findViewingPlace(hung, viewAspect);
        if (place === undefined) {
            wrong.push(`${title} has nowhere to stand`);
            continue;
        }
        const model = createMuseumModel({ start: place });
        const isLarge = hung.area.width > 1.5 * REACH;
        if (model.artworkInReach !== hung && !isLarge && viewAspect === undefined) wrong.push(`${title} is not in reach`);
        // Anything that they overlapped would push them aside as they set off
        model.walking = 'back';
        model.update(stepMs);
        const moved = Math.hypot(model.visitorX - place.x, model.visitorZ - place.z);
        if (moved > (WALK_SPEED * stepMs) / 1000 + 0.001 || model.visitorFloor !== hung.floor) wrong.push(`${title} has something in the way`);
    }
    expect(wrong).toEqual([]);
});
