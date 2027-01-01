import type { Container } from 'pixi.js';
import { pixiTest } from 'v-snap/pixi';
import { createRandom } from '@mvtjs/game-kit/random';
import { advanceTime } from '@mvtjs/pixi';
import { createGalaxyModel, type GalaxyArmKind } from '../../models';
import { GalaxyView } from '../galaxy-view';

pixiTest('arms of stars, winding up', () => createGalaxyWith('stars'));
pixiTest('arms that are waves', () => createGalaxyWith('waves'));

async function createGalaxyWith(armKind: GalaxyArmKind): Promise<Container> {
    const model = createGalaxyModel({ random: createRandom({ seed: 1 }) });
    model.armKind = armKind;
    await advanceTime(12_000, model);
    return GalaxyView({ model, width: 360, height: 320 });
}
