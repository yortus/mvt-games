import { advanceTime } from '@mvtjs/pixi';
import { pixiTest } from 'v-snap/pixi';
import { createArcadeControls } from '@mvtjs/game-kit/input';
import { createGameModel } from '../../models';
import { GameView, SCREEN_HEIGHT, SCREEN_WIDTH } from '../game-view';

const SIZE = { width: SCREEN_WIDTH, height: SCREEN_HEIGHT, pixelArt: false };

pixiTest('at the mouth of the cave', SIZE, () => GameView({ model: createGameModel(), controls: createArcadeControls() }));

// Rising, with a trail of bubbles behind
pixiTest('rising', SIZE, async () => {
    const model = createGameModel();
    const view = GameView({ model, controls: createArcadeControls() });
    model.isBlowingTanks = true;
    await advanceTime(300, model, view);
    return view;
});

// One rise, then a long sink into the floor
pixiTest('crashed', SIZE, async () => {
    const model = createGameModel();
    const view = GameView({ model, controls: createArcadeControls() });
    model.isBlowingTanks = true;
    await advanceTime(16, model, view);
    model.isBlowingTanks = false;
    await advanceTime(5000, model, view);
    return view;
});
