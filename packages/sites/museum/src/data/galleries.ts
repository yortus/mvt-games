import type { Artwork, VisitorPlace } from '../artworks';
import { CHAOS_GALLERY_PLAN } from './chaos-gallery-plan';
import { FILM_GALLERY_PLAN } from './film-gallery-plan';
import type { FloorPoint } from './frame';
import { LOGIC_GALLERY_PLAN } from './logic-gallery-plan';
import { MACHINES_GALLERY_PLAN } from './machines-gallery-plan';
import { MATHEMATICS_GALLERY_PLAN } from './mathematics-gallery-plan';
import { NATURE_GALLERY_PLAN } from './nature-gallery-plan';
import { NIGHT_ROOM_PLAN } from './night-room-plan';
import { PAINTING_GALLERY_PLAN } from './painting-gallery-plan';
import { PIXELS_GALLERY_PLAN } from './pixels-gallery-plan';
import type { GalleryPlan, WalkingSurface, WallText } from './room-plan';
import { ILLUSIONS_GALLERY_PLAN } from './illusions-gallery-plan';
import { SOUND_GALLERY_PLAN } from './sound-gallery-plan';

// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

/** A gallery, as the map shows it. */
export interface Gallery {
    readonly name: string;
    /** Its colour on the map. */
    readonly colour: number;
    readonly floor: number;
    /** Everywhere that a visitor can walk in it. Together they make its shape. */
    readonly surfaces: readonly WalkingSurface[];
    /** Where the map writes its name: the middle of its largest part. */
    readonly nameSpot: FloorPoint;
    /** Where the map takes the visitor: just inside. */
    readonly arrival: VisitorPlace;
    readonly artworks: readonly Artwork[];
}

// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------

/** Every gallery, in the order the museum opens them. */
export const GALLERIES: readonly Gallery[] = [
    createGallery('Chaos', 0xc2492f, CHAOS_GALLERY_PLAN),
    createGallery('Mathematics', 0x2f6f8f, MATHEMATICS_GALLERY_PLAN),
    createGallery('Nature', 0x4f8a3f, NATURE_GALLERY_PLAN),
    createGallery('Logic', 0x7a5ba8, LOGIC_GALLERY_PLAN),
    createGallery('Night Room', 0x3a3a5c, NIGHT_ROOM_PLAN),
    createGallery('Painting', 0xb9801f, PAINTING_GALLERY_PLAN),
    createGallery('Film', 0x8d4059, FILM_GALLERY_PLAN),
    createGallery('Illusions', 0x2c7f78, ILLUSIONS_GALLERY_PLAN),
    createGallery('Pixels', 0x2b4a9b, PIXELS_GALLERY_PLAN),
    createGallery('Sound', 0x7f6a2e, SOUND_GALLERY_PLAN),
    createGallery('Machines', 0x8a5a2b, MACHINES_GALLERY_PLAN),
];

// ---------------------------------------------------------------------------
// Functions
// ---------------------------------------------------------------------------

/** Returns the gallery that the words on a wall introduce, by their title, or undefined for words about something else. */
export function findIntroducedGallery({ title }: Pick<WallText, 'title'>): Gallery | undefined {
    return GALLERIES.find(({ name }) => title === name || title === `The ${name}`);
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

function createGallery(name: string, colour: number, { walkingSurfaces, artworks, arrival, middle }: GalleryPlan): Gallery {
    return { name, colour, floor: arrival.floor, surfaces: walkingSurfaces, nameSpot: middle, arrival, artworks: artworks.map((spot) => spot.artwork) };
}
