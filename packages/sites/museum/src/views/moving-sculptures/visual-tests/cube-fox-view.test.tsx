/** @jsxImportSource @mvtjs/pixi-3d */

import { pixiTest } from 'v-snap/pixi';
import { CubeFoxView } from '../cube-fox-view';
import { createSculptureScene } from './create-sculpture-scene';

// Half way from its second size of cube to its third
pixiTest('as its cubes come apart', () => createSculptureScene(<CubeFoxView x={0} y={0} z={0} isShown={() => true} />, 51_800, 0.45, 2.6));
