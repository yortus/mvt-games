import { pixiTest } from 'v-snap/pixi';
import { advanceTime } from '@mvtjs/pixi';
import { createRoomWavesModel } from '../../models';
import { RoomWavesView } from '../room-waves-view';

pixiTest('the echo gathers at the ear', async () => {
    const model = createRoomWavesModel();
    await advanceTime(2300, model);
    return RoomWavesView({ model, width: 570, height: 493 });
});
