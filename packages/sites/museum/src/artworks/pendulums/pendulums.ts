import type { Artwork } from '../artwork';

// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------

export const PENDULUMS: Artwork = {
    id: 'pendulums',
    title: 'A Hundred Pendulums',
    description: 'These are double pendulums, in which a second arm swings from the end of the first. All one hundred are released at the same moment from very slightly different positions. They keep together for a few seconds and then scatter. Chance plays no part in it. The motion follows exact laws, but any difference at the start grows so quickly that long-range prediction is impossible in practice. Drag the pendulums to lift them into another position, and let go.',
    width: 640,
    height: 480,
    costMs: 0.3,
    hasUsablePicture: true,
    load: async () => (await import('./start-pendulums')).startPendulums,
};
