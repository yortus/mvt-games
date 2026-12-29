import { canvasTest } from 'v-snap';
import { StarsView } from '../stars-view';

canvasTest('narrow stars on octagons', () => StarsView({ model: { tiling: 'octagons', angle: 1.15 }, width: 240, height: 240 }));
canvasTest('stars on twelve-sided tiles', () => StarsView({ model: { tiling: 'dodecagons', angle: 0.9 }, width: 240, height: 240 }));
canvasTest('wide stars on hexagons', () => StarsView({ model: { tiling: 'hexagons', angle: 0.6 }, width: 240, height: 240 }));
