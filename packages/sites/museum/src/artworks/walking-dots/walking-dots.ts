import type { Artwork } from '../artwork';

// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------

export const WALKING_DOTS: Artwork = {
    id: 'walking-dots',
    title: 'Point-Light Walker',
    description: 'In 1973 the Swedish psychologist Gunnar Johansson fixed small lights to the joints of an actor and filmed them in the dark. Anyone shown a single frame saw only scattered dots. As soon as the film ran they saw a person walking. Later studies found that the dots can also suggest a walker\'s sex and mood. The effect is much weaker when the figure is upside down. Drag the picture to walk round the figure.',
    width: 480,
    height: 480,
    costMs: 0.1,
    hasUsablePicture: true,
    load: async () => (await import('./start-walking-dots')).startWalkingDots,
};
