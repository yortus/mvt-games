import { pixiTest } from 'v-snap/pixi';
import { createRandom } from '@mvtjs/game-kit/random';
import { createValleyFlightModel } from '../../models';
import { ValleyWeatherView } from '../valley-weather-view';

const SIZE = { width: 320, height: 180 };

pixiTest('from over the river', SIZE, () => ValleyWeatherView({ flight: createValleyFlightModel({ random: createRandom({ seed: 1 }) }), ...SIZE }));
