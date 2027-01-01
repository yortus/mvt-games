import type { Artwork } from '../artwork';

// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------

export const MAZE: Artwork = {
    id: 'maze',
    title: 'Maze',
    description: 'The maze is built by paths that wander until they are blocked and then start again from somewhere already visited. It is solved with water, which enters at the top left and spreads along every passage at the same speed. The route it takes to the far corner is therefore the shortest. Touch any other part of the maze to find the way there.',
    width: 580,
    height: 580,
    costMs: 0.1,
    hasUsablePicture: true,
    load: async () => (await import('./start-maze')).startMaze,
};
