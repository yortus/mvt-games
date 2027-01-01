import { pixiTest } from 'v-snap/pixi';
import { createCreatureModel } from '../../models';
import { CreatureView } from '../creature-view';

pixiTest('walking, with a stripe drawn down it', () => {
    const model = createCreatureModel();
    model.colour = 6;
    for (let row = 2; row < 12; row++) model.draw(4, row);
    model.update(250);
    return CreatureView({ model, width: 480, height: 384 });
});
