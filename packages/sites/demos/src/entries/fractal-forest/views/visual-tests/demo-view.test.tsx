import { Container } from 'pixi.js';
import { advanceTime } from '@mvtjs/pixi';
import { createRandom } from '@mvtjs/game-kit/random';
import { pixiTest } from 'v-snap/pixi';
import { createDemoModel } from '../../models';
import { DemoView, SCREEN_HEIGHT, SCREEN_WIDTH } from '../demo-view';

const SIZE = { width: SCREEN_WIDTH, height: SCREEN_HEIGHT, pixelArt: false };

/** The forest at a time of year, in seconds from the start of spring, with a year lasting a minute. */
async function poseAt(seconds: number): Promise<ReturnType<typeof DemoView>> {
    const model = createDemoModel({ random: createRandom({ seed: 1 }) });
    const view = DemoView({ model });
    await advanceTime(seconds * 1000, model, view);
    return view;
}

pixiTest('growing in spring', SIZE, () => poseAt(8));
pixiTest('in summer', SIZE, () => poseAt(22));
pixiTest('turning in autumn', SIZE, () => poseAt(38));
pixiTest('bare in winter', SIZE, () => poseAt(52));

// In a wider window: the sky, ground and haze reach on past the screen's sides, behind the trees that do
pixiTest('past the edges of the screen', { ...SIZE, width: SCREEN_WIDTH * 2 }, async () => {
    const view = await poseAt(22);
    const window = new Container();
    view.x = SCREEN_WIDTH / 2;
    window.addChild(view);
    return window;
});
