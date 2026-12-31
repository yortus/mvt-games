import { Container } from 'pixi.js';
import type { ArtworkOptions, ArtworkSession } from '../artwork';
import { createRoomWavesModel, SHAPES } from './models';
import { OVAL_ROOM } from './oval-room';
import { RoomWavesAudioView, RoomWavesView } from './views';

// ---------------------------------------------------------------------------
// Function
// ---------------------------------------------------------------------------

/** Starts the oval room, as something knocks at one focus, with the ear at the other. */
export function startOvalRoom({ playSound }: ArtworkOptions): ArtworkSession {
    const model = createRoomWavesModel();
    return {
        view: new Container({
            children: [
                RoomWavesView({ model, width: OVAL_ROOM.width, height: OVAL_ROOM.height }),
                RoomWavesAudioView({ playSound, arrivals: model }),
            ],
        }),
        controls: [
            {
                kind: 'choice', label: 'Shape of the room', options: SHAPES.map(({ name }) => name),
                index: () => model.shapeIndex,
                onIndexChanged: (index) => { model.shapeIndex = index; },
            },
        ],
        update: model.update,
    };
}
