import { pixiTest } from 'v-snap/pixi';
import { StarsView } from '../stars-view';

pixiTest('narrow stars on octagons', () => StarsView({ model: { tiling: 'octagons', angle: 1.15 }, width: 240, height: 240 }));
pixiTest('stars on twelve-sided tiles', () => StarsView({ model: { tiling: 'dodecagons', angle: 0.9 }, width: 240, height: 240 }));
pixiTest('wide stars on hexagons', () => StarsView({ model: { tiling: 'hexagons', angle: 0.6 }, width: 240, height: 240 }));
