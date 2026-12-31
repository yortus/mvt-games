/** @jsxImportSource @mvtjs/pixi-3d */

import { pixiTest } from 'v-snap/pixi';
import { DoublePendulumView } from '../double-pendulum-view';
import { createSculptureScene } from './create-sculpture-scene';

// They're let go together, and swing as one for the first few seconds
pixiTest('after the pendulums have parted', () => createSculptureScene(<DoublePendulumView x={0} y={0} z={0} isShown={() => true} />, 14_000, 1, 4.6));
