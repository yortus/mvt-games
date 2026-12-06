import { htmlTest } from 'v-snap';
import { createGamePageModel } from '../game-page-model';
import { GamePageView } from '../game-page-view';

const SIZE = { viewport: { width: 320, height: 180 }, width: 320, height: 180 };

/** The page's layer, over a flat stand-in for the game, with the page in the state asked for. */
function pose(options: { readonly isPaused: boolean; readonly isMuted: boolean }): Element {
    const model = createGamePageModel({ isMuted: options.isMuted });
    if (options.isPaused) model.togglePause();
    const screen = document.createElement('div');
    screen.style.cssText = 'position: relative; width: 320px; height: 180px; background: #2a5a7a;';
    screen.append(GamePageView({ model }));
    return screen;
}

htmlTest('paused', SIZE, () => pose({ isPaused: true, isMuted: false }));

// Playing on, with the note in the corner
htmlTest('playing with the sound off', SIZE, () => pose({ isPaused: false, isMuted: true }));
