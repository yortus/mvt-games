import { canvasTest } from 'v-snap';
import { createSameGreyModel, type SameGreyModel } from '../../models';
import { SameGreyView } from '../same-grey-view';

canvasTest('two marked tiles', () => createFloor());
// The bar is one flat grey, so any difference between the tiles would show at its ends
canvasTest('the tiles joined', () => createFloor((model) => {
    model.isJoined = true;
}));
canvasTest('a tile laid beside the other', () => createFloor((model) => {
    model.lift(0);
    model.moveBy(0.12, -0.2);
}));

/** Draws it half its size on the wall, since the test's renderer works out every pixel on the CPU. */
function createFloor(change?: (model: SameGreyModel) => void): ReturnType<typeof SameGreyView> {
    const model = createSameGreyModel();
    change?.(model);
    return SameGreyView({ model, size: 240 });
}
