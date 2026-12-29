import { canvasTest } from 'v-snap';
import { createRandom } from '@mvtjs/game-kit/random';
import { createPlanetModel } from '../../models';
import { PlanetView } from '../planet-view';

canvasTest('turned a little by its own spin', () => PlanetView({ model: createPlanetModel({ random: createRandom({ seed: 1 }) }), width: 270, height: 270 }));
