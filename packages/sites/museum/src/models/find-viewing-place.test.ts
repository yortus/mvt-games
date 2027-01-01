import { expect, it } from 'vitest';
import { HUNG_ARTWORKS, REACH, WALK_SPEED } from '../data';
import { findViewingPlace } from './find-viewing-place';
import { createMuseumModel } from './museum-model';

it('stands the visitor in front of each artwork, near enough to use it unless it is too large, and clear of everything round them', () => {
    const wrong: string[] = [];
    const stepMs = 1;
    for (const hung of HUNG_ARTWORKS) {
        const { title } = hung.artwork;
        const place = findViewingPlace(hung);
        if (place === undefined) {
            wrong.push(`${title} has nowhere to stand`);
            continue;
        }
        const model = createMuseumModel({ start: place });
        const isLarge = hung.area.width > 1.5 * REACH;
        if (model.artworkInReach !== hung && !isLarge) wrong.push(`${title} is not in reach`);
        // Anything that they overlapped would push them aside as they set off
        model.walking = 'back';
        model.update(stepMs);
        const moved = Math.hypot(model.visitorX - place.x, model.visitorZ - place.z);
        if (moved > (WALK_SPEED * stepMs) / 1000 + 0.001 || model.visitorFloor !== hung.floor) wrong.push(`${title} has something in the way`);
    }
    expect(wrong).toEqual([]);
});
