import type { Artwork } from '../artwork';

// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------

export const SOAP_FILM: Artwork = {
    id: 'soap-film',
    title: 'Soap Film',
    description: 'Every bubble here has a centre, and covers the area that is closer to it than to any other. Real foam and cracked mud divide up in much the same way, and the idea is useful on maps as well. In 1855 the physician John Snow drew one around a water pump in Soho, and showed that most of those who had died in a cholera outbreak lived nearer to that pump than to any other. Touch a bubble to burst it.',
    width: 640,
    height: 480,
    costMs: 0.1,
    hasUsablePicture: true,
    load: async () => (await import('./start-soap-film')).startSoapFilm,
};
