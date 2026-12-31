import { pixiTest } from 'v-snap/pixi';
import { createRandom } from '@mvtjs/game-kit/random';
import { createSnowflakeModel, MAX_STEPS } from '../../models';
import { SnowflakeView } from '../snowflake-view';

pixiTest('growing its third step', () => createSnowflake(2.6));
pixiTest('grown', () => createSnowflake(MAX_STEPS));

function createSnowflake(stepsGrown: number): ReturnType<typeof SnowflakeView> {
    const model = createSnowflakeModel({ random: createRandom({ seed: 1 }), stepsGrown });
    return SnowflakeView({ model, width: 270, height: 300 });
}
