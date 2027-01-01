import { pixiTest } from 'v-snap/pixi';
import { createBeamModel, SLOWINGS } from '../../models';
import { BeamView } from '../beam-view';

const SIZE = { width: 480, height: 360 };

pixiTest('part of the way down, slowed', () => {
    const model = createBeamModel();
    model.update(300);
    return BeamView({ model, ...SIZE });
});

pixiTest('at full speed, with a magnet held to it', () => {
    const model = createBeamModel();
    model.slowingIndex = SLOWINGS.indexOf(1);
    model.holdMagnet(0.35, 0.45);
    for (let i = 0; i < 20; i++) model.update(50);
    return BeamView({ model, ...SIZE });
});
