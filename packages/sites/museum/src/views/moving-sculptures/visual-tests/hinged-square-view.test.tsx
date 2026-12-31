/** @jsxImportSource @mvtjs/pixi-3d */

import { pixiTest } from 'v-snap/pixi';
import { HingedSquareView } from '../hinged-square-view';
import { createSculptureScene } from './create-sculpture-scene';

// The hinges hold: each pin goes through a corner of both the pieces that it joins
pixiTest('half way from the triangle', () => createSculptureScene(<HingedSquareView x={0} y={0} facing={Math.PI / 2} z={0} isShown={() => true} />, 9000, 0.75, 3.2));
// The pieces close up with no gaps and no overlaps
pixiTest('as a square', () => createSculptureScene(<HingedSquareView x={0} y={0} facing={Math.PI / 2} z={0} isShown={() => true} />, 14_000, 0.75, 3.2));
