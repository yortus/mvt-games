import type { Gallery, HungArtwork } from '../data';

// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

/** Somewhere in the museum that a link can open at. */
export type LinkPlace = HungArtwork | Gallery;

/** What has become of a place's link lately. */
export type LinkState = 'not-copied' | 'copied' | 'in-address-bar';

/** Copies links to places in the museum, and remembers the last one for a few seconds, for its button to say so. */
export interface LinkCopier {
    readonly stateOf: (place: LinkPlace) => LinkState;
    /**
     * Copies the link to a place. Call it from a click, since browsers refuse
     * it otherwise. A browser that refuses anyway, as on a page without
     * HTTPS, shows the link in its address bar instead, to copy by hand.
     */
    readonly copy: (place: LinkPlace) => Promise<void>;
    readonly update: (deltaMs: number) => void;
}

// ---------------------------------------------------------------------------
// Options
// ---------------------------------------------------------------------------

export interface LinkCopierOptions {
    /** Returns the address that opens the museum at a place. */
    readonly linkTo: (place: LinkPlace) => string;
}

// ---------------------------------------------------------------------------
// Factory
// ---------------------------------------------------------------------------

export function createLinkCopier({ linkTo }: LinkCopierOptions): LinkCopier {
    let lastPlace: LinkPlace | undefined;
    let lastState: LinkState = 'not-copied';
    let leftMs = 0;

    return {
        stateOf: (place) => (place === lastPlace ? lastState : 'not-copied'),
        async copy(place) {
            const link = linkTo(place);
            let state: LinkState = 'copied';
            try {
                await navigator.clipboard.writeText(link);
            }
            catch {
                window.history.replaceState(undefined, '', link);
                state = 'in-address-bar';
            }
            lastPlace = place;
            lastState = state;
            leftMs = REMEMBERED_MS;
        },
        update(deltaMs) {
            if (lastPlace === undefined) return;
            leftMs -= deltaMs;
            if (leftMs <= 0) lastPlace = undefined;
        },
    };
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

const REMEMBERED_MS = 4000;
