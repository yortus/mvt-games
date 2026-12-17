import { Container, Graphics } from 'pixi.js';
import { pixiTest } from 'v-snap/pixi';
import { toDayNumber } from '../../models';
import { DayView, type DayViewBindings } from '../day-view';
import { DAY_SIZE, PAPER_COLOR } from '../view-constants';

// Each pose is 30 October 2026.

const SIZE = { width: DAY_SIZE + 12, height: DAY_SIZE + 12, pixelArt: false };
const DAY = toDayNumber({ year: 2026, month: 10, day: 30 });

pixiTest('to play', SIZE, () => pose({}));
pixiTest('today', SIZE, () => pose({ isToday: () => true }));
pixiTest('started', SIZE, () => pose({ isStarted: () => true }));
pixiTest('solved', SIZE, () => pose({ isStarted: () => true, isSolved: () => true }));
pixiTest('today, solved', SIZE, () => pose({ isToday: () => true, isStarted: () => true, isSolved: () => true }));
pixiTest('not yet playable', SIZE, () => pose({ isPlayable: () => false }));
pixiTest('outside the month, which shows nothing', { ...SIZE, canBeBlank: true }, () => pose({ day: () => -1 }));

/** A day on paper, with `overrides` for its bindings. */
function pose(overrides: Partial<DayViewBindings>): Container {
    const view = new Container();
    view.addChild(new Graphics().rect(0, 0, SIZE.width, SIZE.height).fill(PAPER_COLOR));
    view.addChild(DayView({
        x: 6, y: 6, day: () => DAY, isToday: () => false, isPlayable: () => true, isSolved: () => false, isStarted: () => false,
        onPressed: () => undefined,
        ...overrides,
    }));
    return view;
}
