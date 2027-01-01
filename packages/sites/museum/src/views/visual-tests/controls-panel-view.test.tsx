import type { Container } from 'pixi.js';
import { pixiTest } from 'v-snap/pixi';
import type { ArtworkControl } from '../../artworks';
import { createControlsPanelViewModel } from '../controls-panel-view-model';
import { ControlsPanelView } from '../controls-panel-view';

const CONTROLS: readonly ArtworkControl[] = [
    { kind: 'slider', label: 'Breeze', min: 0, max: 4, value: () => 1, onValueChanged: () => {} },
    { kind: 'choice', label: 'Leaf', options: ['Broad', 'Narrow', 'Barbed'], index: () => 2, onIndexChanged: () => {} },
    { kind: 'button', label: 'Grow again', onPressed: () => {} },
];

// As it hangs beside its picture while the visitor walks past
pixiTest('not in use', () => createPanel(false));

// With the visitor taking a closer look, and the second control chosen
pixiTest('in use', () => createPanel(true));

// As it hangs in a dark gallery, where a white card would light the room
pixiTest('in the dark', () => createPanel(true, true));

// As the map's hangs, with a button for each gallery, and one chosen by the keys in the second column
pixiTest('a long list of buttons', () => {
    const panel = createControlsPanelViewModel(Array.from({ length: 9 }, (_, i) => ({ kind: 'button', label: `Room ${i + 1}`, onPressed: () => {} })));
    panel.choose(3);
    return ControlsPanelView({ panel, isWorkedByKeys: () => true });
});

function createPanel(isInUse: boolean, isDark = false): Container {
    const panel = createControlsPanelViewModel(CONTROLS);
    panel.choose(1);
    return ControlsPanelView({ panel, isWorkedByKeys: () => isInUse, isDark });
}
