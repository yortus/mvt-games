import type { Container } from 'pixi.js';
import { pixiTest } from 'v-snap/pixi';
import { createRandom } from '@mvtjs/game-kit/random';
import { advanceTime } from '@mvtjs/pixi';
import { createTracksModel } from '../../models';
import { TracksView } from '../tracks-view';

pixiTest('two collisions, one still flying', async (): Promise<Container> => {
    const model = createTracksModel({ random: createRandom({ seed: 2 }), chamberWidth: 340 / 300 });
    model.collide(0.4, 0.35);
    await advanceTime(1500, model);
    model.collide(0.35, 0.72);
    await advanceTime(700, model);
    return TracksView({ model, width: 340, height: 300 });
});
