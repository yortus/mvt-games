import { htmlTest } from 'v-snap';
import '../../arcade.css';
import type { DeviceKind } from '@mvtjs/game-kit/device';
import type { HowToPlay } from '../../../entry-types';
import { HowToPlayView } from '../how-to-play-view';
import { wearTheme } from './wear-theme.test-support';

/**
 * A game's controls, for the keyboard and for touch. The arcade controls show
 * as their keys from the table. One action has a note, and one has a note
 * for touch only. One action uses inputs pressed together. Some use buttons
 * on the screen, and some are for one kind of device only.
 */
const GAME: HowToPlay = {
    intro: 'Fly over the land, keep your fuel up, and destroy the base at the end of the run.',
    controls: [
        { action: 'Move', inputs: [{ control: 'dpad' }], touchInputs: ['joystick'] },
        {
            action: 'Shoot',
            inputs: [{ control: 'primary' }],
            touchInputs: [{ button: 'Fire' }],
            note: 'Two shots in the air at most',
            touchNote: 'A finger held down fires too',
        },
        { action: 'Somersault', inputs: [[{ control: 'primary' }, { control: 'up' }, 'forward']], touchInputs: [[{ button: 'Atk' }, 'up', 'forward']] },
        { action: 'Stop', touchInputs: ['tap'] },
        { action: 'Restart', inputs: [{ control: 'restart' }] },
    ],
    notes: ['A rock that hits you costs a ship; you have 3.'],
};

/** A demo's controls, for the mouse and touch only, so the table has no keyboard column, and one for the mouse only. */
const DEMO: HowToPlay = {
    intro: 'Choose a fractal from the panel.',
    controls: [
        { action: 'Move', inputs: ['drag'] },
        { action: 'Zoom', inputs: ['wheel', 'pinch', 'double-tap'] },
        { action: 'Recentre', inputs: ['click'] },
    ],
};

/** Returns the view, as a device of `deviceKind` shows it, in a panel the width of the info panel's page, on its background. */
function inPanel(howToPlay: HowToPlay, deviceKind: DeviceKind): HTMLElement {
    const panel = document.createElement('div');
    // On the panel's surface, in whatever theme the page wears
    panel.style.cssText = 'width:520px;padding:16px;background:var(--theme-surface);color:var(--theme-text);font-family:sans-serif;';
    panel.append(HowToPlayView({ howToPlay: () => howToPlay, deviceKind }));
    return panel;
}

htmlTest('a game, on a desktop, with keys only', () => inPanel(GAME, 'desktop'));

htmlTest('a game, on a phone, with touch only', () => inPanel(GAME, 'handheld'));

htmlTest('a game, on a laptop with a touch screen, with keys and touch', () => inPanel(GAME, 'touch-desktop'));

htmlTest('a demo, on a desktop, with the mouse', () => inPanel(DEMO, 'desktop'));

htmlTest('a demo, on a phone, with touch only', () => inPanel(DEMO, 'handheld'));

htmlTest('a game, on a desktop, with keys only, in the Night theme', () => {
    wearTheme('dark');
    return inPanel(GAME, 'desktop');
});

htmlTest('a game, on a desktop, with keys only, in the Paper theme', () => {
    wearTheme('light');
    return inPanel(GAME, 'desktop');
});
