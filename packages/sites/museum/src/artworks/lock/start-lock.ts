import { Container } from 'pixi.js';
import type { ArtworkOptions, ArtworkSession } from '../artwork';
import { LOCK } from './lock';
import { createLockModel } from './models';
import { LockAudioView, LockView } from './views';

// ---------------------------------------------------------------------------
// Function
// ---------------------------------------------------------------------------

/** Starts the lock, with keys that `random` cuts, and the first of them on its way in. */
export function startLock({ random, playSound }: ArtworkOptions): ArtworkSession {
    const model = createLockModel({ random });
    return {
        view: new Container({
            children: [
                LockView({ model, width: LOCK.width, height: LOCK.height }),
                LockAudioView({ playSound, lock: model }),
            ],
        }),
        controls: [
            {
                kind: 'choice', label: 'Key', options: model.keys.map((_, i) => String(i + 1)),
                index: () => model.keyIndex,
                onIndexChanged: model.tryKey,
            },
            { kind: 'button', label: 'Turn the key', onPressed: model.turnKey },
        ],
        update: model.update,
    };
}
