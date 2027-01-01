import type { Artwork } from '../artwork';

// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------

export const TREE: Artwork = {
    id: 'tree',
    title: 'Tree in Four Seasons',
    description: 'The trunk divides into two branches, each branch divides again, and after nine rounds there are about five hundred twigs. Every tree uses its own version of this rule, with a different spread, lean and rate of shrinking. The year passes in a minute or so. After the leaves have fallen the tree makes way for another, which begins to grow in spring.',
    width: 640,
    height: 560,
    costMs: 0.5,
    hasUsablePicture: false,
    load: async () => (await import('./start-tree')).startTree,
};
