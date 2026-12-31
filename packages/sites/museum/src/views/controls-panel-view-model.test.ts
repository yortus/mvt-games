import { expect, it } from 'vitest';
import type { ArtworkControl } from '../artworks';
import { createControlsPanelViewModel } from './controls-panel-view-model';

it('changes the chosen control, and stops at the ends of the panel, a slider and a choice', () => {
    let speed = 1;
    let colour = 0;
    let pressCount = 0;
    const controls: readonly ArtworkControl[] = [
        { kind: 'slider', label: 'Speed', min: 0, max: 2, value: () => speed, onValueChanged: (value) => { speed = value; } },
        { kind: 'choice', label: 'Colour', options: ['Red', 'Blue'], index: () => colour, onIndexChanged: (index) => { colour = index; } },
        { kind: 'button', label: 'Again', onPressed: () => { pressCount++; } },
    ];
    const panel = createControlsPanelViewModel(controls);
    panel.moveBy(-1);
    for (let i = 0; i < 100; i++) panel.changeBy(1);
    expect(speed).toBe(2);
    panel.press();
    expect(pressCount).toBe(0);

    panel.moveBy(1);
    panel.changeBy(1);
    panel.changeBy(1);
    expect(colour).toBe(1);

    panel.moveBy(1);
    panel.moveBy(1);
    panel.changeBy(1);
    panel.press();
    expect({ speed, colour, pressCount }).toEqual({ speed: 2, colour: 1, pressCount: 1 });
});

it('moves both ways through a long list of buttons, and never off the end of a row that is not full', () => {
    const controls = Array.from({ length: 9 }, (_, i): ArtworkControl => ({ kind: 'button', label: String(i), onPressed: () => {} }));
    const panel = createControlsPanelViewModel(controls);
    panel.changeBy(1);
    panel.changeBy(1);
    expect(panel.chosenIndex).toBe(1);
    panel.moveBy(10);
    expect(panel.chosenIndex).toBe(7);
    panel.changeBy(-1);
    panel.moveBy(1);
    panel.changeBy(1);
    expect(panel.chosenIndex).toBe(8);
});
