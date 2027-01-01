import type { Artwork } from '../artwork';

// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------

export const SAME_GREY: Artwork = {
    id: 'same-grey',
    title: 'Checker Shadow',
    description: 'Two of the tiles on this floor are printed in exactly the same grey. One is a dark tile in the light and the other a pale tile in the shadow, and it is hard to see them as equal. Edward Adelson of MIT published the first picture of this kind in 1995. The eye allows for the shadow, which in ordinary life is the right thing to do. Drag either marked tile across to the other to compare them.',
    width: 480,
    height: 480,
    costMs: 0.1,
    hasUsablePicture: true,
    load: async () => (await import('./start-same-grey')).startSameGrey,
};
