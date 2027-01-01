import type { Audio90PlayOptions, Audio90Sound } from 'audio90';
import type { Container } from 'pixi.js';
import type { Random } from '@mvtjs/game-kit/random';
import type { Visit } from './visit';

// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

/**
 * An artwork, as the museum lists it. It's a 2D picture that moves, with its
 * own model and view. It doesn't depend on the museum, which hangs it on a
 * wall with its label and its controls beside it.
 */
export interface Artwork {
    readonly id: string;
    readonly title: string;
    /** The words on its label, about sixty. */
    readonly description: string;
    /** The picture's size, in its own pixels, which is also its shape on the wall. */
    readonly width: number;
    readonly height: number;
    /**
     * Roughly how much of the CPU's time it takes to run, in milliseconds a
     * frame, on a laptop. The museum adds these up to choose how many
     * artworks run at once. It's 0 for a picture that never moves, which is
     * drawn only once.
     */
    readonly costMs: number;
    /**
     * Whether the picture is always drawn as sharply as it can be. Most are
     * drawn with fewer pixels from further away, which saves a lot of work.
     * Dots that are each about a pixel wide would grow as the pixels did.
     * Defaults to false.
     */
    readonly isAlwaysSharp?: boolean;
    /** Whether the visitor can use the picture itself, such as by dragging across it, as well as the controls beside it. */
    readonly hasUsablePicture: boolean;
    /** Who made it, for a real work that someone else made. The museum's own artworks leave this out. */
    readonly loan?: LoanDetails;
    /** Imports the artwork's code, and returns how to start it. */
    readonly load: () => Promise<StartArtwork>;
}

/**
 * Where a real work comes from, and the terms on which its photo can be
 * shown. Its label shows them, and the page's list of artworks links to them.
 */
export interface LoanDetails {
    readonly maker: string;
    /** When it was made and of what, how large it is, and where it's kept, as far as those are known. */
    readonly made: string;
    /** Who took the photo, or released it, by the name to credit. */
    readonly photo: string;
    readonly licence: string;
    readonly licenceUrl: string;
    /** Where the photo came from, and its own page there. */
    readonly source: string;
    readonly sourceUrl: string;
    /** What was done to the photo before it was hung here. */
    readonly change: string;
}

export type StartArtwork = (options: ArtworkOptions) => ArtworkSession;

export interface ArtworkOptions {
    /** The same source grows the same artwork. */
    readonly random: Random;
    /** The visit, which the things in the entrance show, such as the map. An artwork has no need of it. */
    readonly visit: Visit;
    /**
     * Returns a model that several artworks show at once, such as one flight
     * that five screens each draw in a way of their own. The first of them to
     * start creates it, and the others receive the same one.
     */
    readonly shareModel: ShareModel;
    /**
     * Plays one of the artwork's own sounds. Only the artwork that the
     * visitor is at is heard, so that two are never heard at once, and
     * nothing plays for the others.
     */
    readonly playSound: PlaySound;
}

/** Plays a sound once, as an Audio90's own `play` does. */
export type PlaySound = (sound: Audio90Sound, options?: Audio90PlayOptions) => void;

export type ShareModel = <Model extends SharedModel>(source: SharedModelSource<Model>) => Model;

/** Where a shared model comes from. Artworks that pass the same source share one model. */
export interface SharedModelSource<Model extends SharedModel = SharedModel> {
    /** What it grows from, together with the visitor's ticket, as an artwork does from its own id. */
    readonly id: string;
    readonly create: (options: Pick<ArtworkOptions, 'random'>) => Model;
}

/** The museum advances a shared model once a frame while any of its artworks run, so none of them do. */
export interface SharedModel {
    readonly update: (deltaMs: number) => void;
}

/** An artwork, started. */
export interface ArtworkSession {
    /** The artwork's view. The screen that shows it updates, refreshes and destroys it. */
    readonly view: Container;
    /** What the visitor can change, in the order that the panel shows them. */
    readonly controls: readonly ArtworkControl[];
    /** The light that the picture gives off. In a dark gallery, it's what lights the room. */
    readonly glow?: ArtworkGlow;
    /** Advances the artwork's own model. An artwork that has only a shared one leaves this out. */
    readonly update?: (deltaMs: number) => void;
}

/** The light that a picture gives off, as it changes. */
export interface ArtworkGlow {
    /** Its colour, from 0x000000 to 0xffffff. */
    readonly colour: () => number;
    /** How bright it is: 0 for a black picture, and about 1 for one that lights the floor in front of it well. A flash can be brighter. */
    readonly brightness: () => number;
}

/** Something that the visitor can change about an artwork. The museum draws it, so that every artwork's controls look and work alike. */
export type ArtworkControl = ArtworkSlider | ArtworkChoice | ArtworkButton;

export interface ArtworkSlider {
    readonly kind: 'slider';
    readonly label: string;
    readonly min: number;
    readonly max: number;
    readonly value: () => number;
    readonly onValueChanged: (value: number) => void;
}

export interface ArtworkChoice {
    readonly kind: 'choice';
    readonly label: string;
    readonly options: readonly string[];
    /** Which of the options is chosen, or -1 when none of them is. */
    readonly index: () => number;
    readonly onIndexChanged: (index: number) => void;
}

export interface ArtworkButton {
    readonly kind: 'button';
    readonly label: string;
    readonly onPressed: () => void;
}
