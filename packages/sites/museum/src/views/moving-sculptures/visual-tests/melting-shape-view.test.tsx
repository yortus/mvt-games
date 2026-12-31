/** @jsxImportSource @mvtjs/pixi-3d */

import { pixiTest } from 'v-snap/pixi';
import { MeltingShapeView } from '../melting-shape-view';
import { createSculptureScene } from './create-sculpture-scene';

pixiTest('as a twisted column', () => createSculptureScene(<MeltingShapeView x={0} y={0} z={0} isShown={() => true} />, 19_500, 0.5, 2.8));
