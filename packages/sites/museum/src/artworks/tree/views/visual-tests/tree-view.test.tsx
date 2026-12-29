import { canvasTest } from 'v-snap';
import { createRandom } from '@mvtjs/game-kit/random';
import { createTreeModel } from '../../models';
import { TreeView } from '../tree-view';

canvasTest('growing in spring', () => createTree(0.07));
canvasTest('in summer', () => createTree(0.4));
canvasTest('losing its leaves in autumn', () => createTree(0.67));

function createTree(yearProgress: number): ReturnType<typeof TreeView> {
    const model = createTreeModel({ random: createRandom({ seed: 1 }), yearProgress });
    return TreeView({ model, width: 320, height: 280 });
}
