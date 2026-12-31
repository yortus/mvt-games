import { pixiTest } from 'v-snap/pixi';
import { createRandom } from '@mvtjs/game-kit/random';
import { advanceTime } from '@mvtjs/pixi';
import { createMazeModel } from '../../models';
import { MazeView } from '../maze-view';

pixiTest.each([{ name: 'growing', phase: 'growing' }, { name: 'solved', phase: 'solved' }, { name: 'being swept away', phase: 'sweeping' }])('$name', async ({ phase }) => {
    const model = createMazeModel({ random: createRandom({ seed: 1 }), columns: 14, rows: 14 });
    while (model.phase !== phase) await advanceTime(100, model);
    if (phase === 'sweeping') await advanceTime(800, model);
    return MazeView({ model, width: 240, height: 240 });
});
