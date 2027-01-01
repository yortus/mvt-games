import type { Artwork } from '../artwork';

// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------

export const BRUSHWORK: Artwork = {
    id: 'brushwork',
    title: 'Brushwork',
    description: 'Oil paint is stiff enough to keep the marks of the bristles, and the direction of a stroke can suggest wind, water or the slope of a field. These strokes follow a current that runs unseen beneath the picture. The broadest were laid down first and the finest last. Drag across the canvas to add some of your own.',
    width: 620,
    height: 700,
    costMs: 0.2,
    hasUsablePicture: true,
    load: async () => (await import('./start-brushwork')).startBrushwork,
};
