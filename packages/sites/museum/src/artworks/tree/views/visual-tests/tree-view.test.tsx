import { pixiTest } from 'v-snap/pixi';
import { createRandom } from '@mvtjs/game-kit/random';
import { createTreeModel } from '../../models';
import { TreeView } from '../tree-view';

pixiTest('growing in spring', () => createTree(0.07));
pixiTest('in summer', () => createTree(0.4));
pixiTest('losing its leaves in autumn', () => createTree(0.67));

function createTree(yearProgress: number): ReturnType<typeof TreeView> {
    const model = createTreeModel({ random: createRandom({ seed: 1 }), yearProgress });
    return TreeView({ model, width: 320, height: 280 });
}
