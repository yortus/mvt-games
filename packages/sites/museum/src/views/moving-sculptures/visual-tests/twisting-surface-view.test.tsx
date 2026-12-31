/** @jsxImportSource @mvtjs/pixi-3d */

import { pixiTest } from 'v-snap/pixi';
import { TwistingSurfaceView } from '../twisting-surface-view';
import { createSculptureScene } from './create-sculpture-scene';

pixiTest('part way between its two shapes', () => createSculptureScene(<TwistingSurfaceView x={0} y={0} z={0} isShown={() => true} />, 6000, 0.6, 3.4));
