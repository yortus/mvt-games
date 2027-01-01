/** @jsxImportSource @mvtjs/pixi-3d */

import { pixiTest } from 'v-snap/pixi';
import { RisingSpheresView } from '../rising-spheres-view';
import { createSculptureScene } from './create-sculpture-scene';

// The spheres hang from a grid under the roof, each on a wire of its own
pixiTest('as a dome', () => createSculptureScene(<RisingSpheresView x={0} middleY={0} findRoof={() => 3} archZs={[-2, 0, 2]} z={0} isShown={() => true} />, 35_000, 0.8, 14));
