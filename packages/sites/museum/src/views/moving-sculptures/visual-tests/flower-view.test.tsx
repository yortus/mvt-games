/** @jsxImportSource @mvtjs/pixi-3d */

import { pixiTest } from 'v-snap/pixi';
import { FlowerView } from '../flower-view';
import { createSculptureScene } from './create-sculpture-scene';

pixiTest('open', () => createSculptureScene(<FlowerView x={0} y={0} z={0} isShown={() => true} />, 12_000, 0.6, 4.4));
