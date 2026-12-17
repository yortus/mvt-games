import { advanceTime } from '@mvtjs/pixi';
import { pixiTest } from 'v-snap/pixi';
import { createArcadeControls } from '@mvtjs/game-kit/input';
import { createGameModel } from '../../models';
import { GameView, SCREEN_HEIGHT, SCREEN_WIDTH } from '../game-view';

const SIZE = { width: SCREEN_WIDTH, height: SCREEN_HEIGHT, pixelArt: false };

pixiTest('at the start', SIZE, () => GameView({ model: createGameModel(), controls: createArcadeControls() }));

// Partway between two cells, after a turn
pixiTest('sliding round a turn', SIZE, async () => {
    const model = createGameModel();
    const view = GameView({ model, controls: createArcadeControls() });
    await advanceTime(500, model, view);
    model.direction = 'down';
    await advanceTime(380, model, view);
    return view;
});

// Straight on into the fence
pixiTest('game over', SIZE, async () => {
    const model = createGameModel();
    const view = GameView({ model, controls: createArcadeControls() });
    await advanceTime(5000, model, view);
    return view;
});
