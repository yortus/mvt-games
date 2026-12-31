import { pixiTest } from 'v-snap/pixi';
import { createRandom } from '@mvtjs/game-kit/random';
import { createPlanetModel } from '../../models';
import { PlanetView } from '../planet-view';

pixiTest('turned a little by its own spin', () => PlanetView({ model: createPlanetModel({ random: createRandom({ seed: 1 }) }), width: 270, height: 270 }));
