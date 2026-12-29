import { canvasTest } from 'v-snap';
import { GOLDEN_ANGLE } from '../../models';
import { SeedHeadView } from '../seed-head-view';

canvasTest('at the golden angle, with its spirals in colour', () => (
    SeedHeadView({ model: { angle: GOLDEN_ANGLE, spiralCount: 34, nextSeed: 0.5, seedsPassed: 200 }, width: 280, height: 280 })
));
canvasTest('a little off it', () => SeedHeadView({ model: { angle: 138.2, spiralCount: 0, nextSeed: 0.5, seedsPassed: 200 }, width: 280, height: 280 }));
