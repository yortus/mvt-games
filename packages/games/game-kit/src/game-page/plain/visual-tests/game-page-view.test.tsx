import { htmlTest } from 'v-snap';
import { createPageSound } from '../../../runner';
import { createMemoryStore } from '../../../storage';
import { createGamePageModel } from '../game-page-model';
import { GamePageView } from '../game-page-view';

const WIDTH = 400;
const HEIGHT = 320;
const SIZE = { viewport: { width: WIDTH, height: HEIGHT }, width: WIDTH, height: HEIGHT };
const ID = 'test-game';

/** The view, over a flat stand-in for the game, with the settings in the state asked for. */
function pose(options: { readonly isPaused: boolean; readonly isMuted: boolean }): Element {
    // A stand-in for the game's page, with a sound that stays silent, and settings as if kept from a last visit
    const page = { isPaused: false, isMeasured: false, sound: createPageSound({ isEnabled: false }) };
    const store = createMemoryStore();
    store.writeJson(`${ID}:muted`, options.isMuted);
    store.writeJson(`${ID}:volumes`, { music: 0.5, sfx: 0.8 });
    const model = createGamePageModel({ page, id: ID, hasPerfmon: true, store });
    if (options.isPaused) model.pause();
    const screen = document.createElement('div');
    screen.style.cssText = `position: relative; width: ${WIDTH}px; height: ${HEIGHT}px; background: #2a5a7a;`;
    screen.append(GamePageView({ model }));
    return screen;
}

// The pause menu, with the Perfmon's button, on a page that offers it
htmlTest('paused', SIZE, () => pose({ isPaused: true, isMuted: false }));

// Playing on, with the pause button in one corner and the note in the other
htmlTest('playing with the sound off', SIZE, () => pose({ isPaused: false, isMuted: true }));
