import type { Container } from 'pixi.js';
import { pixiTest } from 'v-snap/pixi';
import { createRandom } from '@mvtjs/game-kit/random';
import { createCityModel } from '../../models';
import { CityView } from '../city-view';

pixiTest('part way through a power cut', (): Container => {
    const model = createCityModel({ random: createRandom({ seed: 1 }) });
    model.cutPower();
    model.update(1500);
    return CityView({ model, width: 480, height: 270 });
});
