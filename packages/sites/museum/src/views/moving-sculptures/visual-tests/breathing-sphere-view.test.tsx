/** @jsxImportSource @mvtjs/pixi-3d */

import { pixiTest } from 'v-snap/pixi';
import { BreathingSphereView } from '../breathing-sphere-view';
import { createSculptureScene } from './create-sculpture-scene';

pixiTest('half open', () => createSculptureScene(<BreathingSphereView x={0} y={0} cableTop={1.6} z={0} isShown={() => true} />, 0, 0, 4.6));
