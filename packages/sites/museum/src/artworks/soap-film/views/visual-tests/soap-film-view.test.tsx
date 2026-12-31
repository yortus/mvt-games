import { pixiTest } from 'v-snap/pixi';
import { advanceTime } from '@mvtjs/pixi';
import { createRandom } from '@mvtjs/game-kit/random';
import { createSoapFilmModel } from '../../models';
import { SoapFilmView } from '../soap-film-view';

pixiTest('a bubble has just popped', async () => {
    const model = createSoapFilmModel({ random: createRandom({ seed: 1 }), sheetWidth: 4 / 3 });
    const view = SoapFilmView({ model, width: 320, height: 240 });
    model.popAt(0.6, 0.5);
    await advanceTime(150, model, view);
    return view;
});
