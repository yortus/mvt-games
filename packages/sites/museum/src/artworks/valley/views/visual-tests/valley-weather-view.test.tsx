import { canvasTest } from 'v-snap';
import { createRandom } from '@mvtjs/game-kit/random';
import { createValleyFlightModel } from '../../models';
import { ValleyWeatherView } from '../valley-weather-view';

const SIZE = { width: 320, height: 180 };

canvasTest('from over the river', SIZE, () => ValleyWeatherView({ flight: createValleyFlightModel({ random: createRandom({ seed: 1 }) }), ...SIZE }));
