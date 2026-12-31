import type { Artwork } from '../artwork';

// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------

export const OVAL_ROOM: Artwork = {
    id: 'oval-room',
    title: 'Sound in an Oval Room',
    description: 'This is a plan of the room you are standing in, with sound slowed down 60 times. An oval has two special places, its foci. Sound that spreads out from one of them bounces off the wall and gathers at the other, because every route between them is the same length. Touch the floor to knock on it, and drag the ear to listen from somewhere else. The line below shows what reaches the ear.',
    width: 855,
    height: 740,
    costMs: 0.4,
    hasUsablePicture: true,
    load: async () => (await import('./start-oval-room')).startOvalRoom,
};
