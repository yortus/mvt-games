import type { Artwork } from '../artwork';

// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------

export const MANDELBROT: Artwork = {
    id: 'mandelbrot',
    title: 'The Mandelbrot Set',
    description: 'Benoit Mandelbrot was working at IBM when he made his first detailed pictures of this shape in 1980. To test a number, square it, add the original number and repeat. If the result never grows beyond a certain size, the number belongs to the set and is shown dark. The edge can be enlarged without limit and always reveals more detail. Here it is magnified up to almost nine thousand times. Touch any part of it to go there.',
    width: 640,
    height: 480,
    costMs: 0.1,
    hasUsablePicture: true,
    load: async () => (await import('./start-mandelbrot')).startMandelbrot,
};
