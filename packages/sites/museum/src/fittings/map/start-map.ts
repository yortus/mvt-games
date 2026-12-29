import type { ArtworkOptions, ArtworkSession } from '../../artworks';
import { GALLERIES } from '../../data';
import { MapView } from './views';

// ---------------------------------------------------------------------------
// Function
// ---------------------------------------------------------------------------

/** Starts the map. It has no model of its own, since it shows the visit. */
export function startMap({ visit }: ArtworkOptions): ArtworkSession {
    return {
        view: MapView({ visit, onGalleryPressed: (gallery) => visit.goTo(gallery.arrival) }),
        controls: GALLERIES.map((gallery) => ({
            kind: 'button', label: gallery.name, onPressed: () => visit.goTo(gallery.arrival),
        })),
        update: () => {},
    };
}
