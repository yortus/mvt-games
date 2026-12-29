import { canvasTest } from 'v-snap';
import { createFootstepsModel } from '../../models';
import { FootstepsView } from '../footsteps-view';

// The two bars of a pair are always level with each other, with the stripes and without them
canvasTest('over the stripes', () => createFootsteps(1));
canvasTest('without the stripes', () => createFootsteps(0));

/** Draws it half its size on the wall, since the test's renderer works out every pixel on the CPU. */
function createFootsteps(contrast: number): ReturnType<typeof FootstepsView> {
    const model = createFootstepsModel();
    model.contrast = contrast;
    model.update(6000);
    return FootstepsView({ model, size: 240 });
}
