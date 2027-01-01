import type { Artwork } from '../artwork';

// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------

// One valley, on five screens, in the order that computers learned to draw it.
// Each screen is as wide, for its height, as the screens of its time.

export const VALLEY_LINES: Artwork = {
    id: 'valley-lines',
    title: 'Valley in Wireframe',
    description: 'The five screens along these walls show the same flight at the same moment, each drawn as a computer of its period might have drawn it. In about 1980 that meant a few hundred points joined by lines. Working out which hills hid the others took too long, so all of them can be seen at once. Press on any of the screens to steer.',
    width: 640,
    height: 480,
    costMs: 0.4,
    hasUsablePicture: true,
    load: async () => (await import('./start-valley-screens')).startValleyLines,
};

export const VALLEY_FLAT: Artwork = {
    id: 'valley-flat',
    title: 'Valley in Flat Colour',
    description: 'By the late 1980s home computers could draw solid hills. Each triangle is filled with one colour from a palette of about sixteen. The furthest hills are drawn first and nearer ones on top of them, which programmers called the painter\'s algorithm. When evening comes, the computer switches to a different set of colours.',
    width: 640,
    height: 480,
    costMs: 0.4,
    hasUsablePicture: true,
    load: async () => (await import('./start-valley-screens')).startValleyFlat,
};

export const VALLEY_COLUMNS: Artwork = {
    id: 'valley-columns',
    title: 'Valley in Columns',
    description: 'Some programmers of the early 1990s gave up triangles altogether. The ground is stored as a map of heights, and the picture is assembled from 320 upright strips. For each strip the computer looks along a line from the viewer to the horizon and fills in the ground wherever it rises into sight. The dots in the sky mix two blues to suggest the shades between them.',
    width: 640,
    height: 400,
    costMs: 2,
    hasUsablePicture: true,
    load: async () => (await import('./start-valley-screens')).startValleyColumns,
};

export const VALLEY_WEATHER: Artwork = {
    id: 'valley-weather',
    title: 'Valley in Haze',
    description: 'In the early 2000s graphics chips became able to run a small program for every pixel. Games soon had soft shadows, misty distances and rivers that reflected the hills. They also had strong colours, and a fondness left over from the 1990s for lens flare, the rings of light that appear in a photograph taken towards the sun.',
    width: 640,
    height: 360,
    costMs: 0.1,
    hasUsablePicture: true,
    load: async () => (await import('./start-valley-screens')).startValleyWeather,
};

export const VALLEY_LIGHT: Artwork = {
    id: 'valley-light',
    title: 'Valley in Natural Light',
    description: 'The landscape is unchanged, but most of the work now goes into the light. For each of about a million pixels, the program follows a line of sight until it reaches a tree, water, cloud or the open sky. It then works out how sunlight arrived there and how the air scattered it on the way, which is what turns the sky red at dawn. Moving the sun here changes the other four screens as well.',
    width: 860,
    height: 360,
    costMs: 0.1,
    hasUsablePicture: true,
    load: async () => (await import('./start-valley-screens')).startValleyLight,
};
