import { definePixiLoader, type EntrySession } from '@mvtjs/game-kit/entry-types';
import { createRandom } from '@mvtjs/game-kit/random';
import { createDemoModel } from '../models';
import { DemoView, SCREEN_HEIGHT, SCREEN_WIDTH } from '../views';

// ---------------------------------------------------------------------------
// Factory
// ---------------------------------------------------------------------------

/** Returns how to start the double pendulum, which has no assets to load. */
export const load = definePixiLoader(async () => {
    return {
        kind: 'pixi',
        screenWidth: SCREEN_WIDTH,
        screenHeight: SCREEN_HEIGHT,
        // Long enough for the trail to fill
        thumbnailAdvanceMs: 4000,

        start({ stage }): EntrySession {
            // A new seed each visit, so each visit's swing starts from a new pose
            const model = createDemoModel({ random: createRandom({ seed: Math.floor(Math.random() * 2 ** 32) }) });
            const view = DemoView({ model });
            stage.addChild(view);

            return {
                // The host ticks the view with the rest of the stage
                update(deltaMs: number): void {
                    model.update(deltaMs);
                },
                destroy(): void {
                    stage.removeChild(view);
                    view.destroy({ children: true });
                },
            };
        },
    };
});
