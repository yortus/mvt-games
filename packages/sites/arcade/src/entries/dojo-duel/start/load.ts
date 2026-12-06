import { definePixiLoader, type EntrySession } from '@mvtjs/game-kit/entry-types';
import { createRandom } from '@mvtjs/game-kit/random';
import { createGameModel } from '../models';
import { GameView, SCREEN_WIDTH, SCREEN_HEIGHT } from '../views';

// ---------------------------------------------------------------------------
// Factory
// ---------------------------------------------------------------------------

/** Returns how to start Dojo Duel, which has no assets to load. */
export const load = definePixiLoader(async () => {
    return {
        kind: 'pixi',
        soundChip: 'audio80',
        pixelArt: true,
        screenWidth: SCREEN_WIDTH,
        screenHeight: SCREEN_HEIGHT,
        thumbnailAdvanceMs: 2000,
        arcadeControls: { showDpad: true, showPrimary: true, primaryLabel: 'Atk' },

        start({ stage, music, sfx, controls }): EntrySession {
            // A new seed each visit, so each visit's opponent fights a new way
            const gameModel = createGameModel({ random: createRandom({ seed: Math.floor(Math.random() * 2 ** 32) }) });
            const gameView = GameView({ model: gameModel, music, sfx, controls });
            stage.addChild(gameView);

            return {
                // The host ticks the view with the rest of the stage
                update(deltaMs: number): void {
                    gameModel.update(deltaMs);
                },

                destroy(): void {
                    stage.removeChild(gameView);
                    gameView.destroy({ children: true });
                },
            };
        },
    };
});
