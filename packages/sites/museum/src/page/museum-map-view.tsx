/** @jsxImportSource @mvtjs/html */

import type { Artwork, Visit } from '../artworks';
import { GALLERIES, type Gallery } from '../data';
import { findMapFloor, GALLERY_RECTS, MAP_FLOORS, type MapFloor, type MapRect, toMapX, toMapY } from '../map';
import './museum-map-view.css';

// ---------------------------------------------------------------------------
// Bindings
// ---------------------------------------------------------------------------

export interface MuseumMapViewBindings {
    /** Where the visitor is. */
    readonly visit: Pick<Visit, 'visitorX' | 'visitorZ' | 'visitorFloor' | 'visitorHeading'>;
    /** The visitor pressed a gallery, to go straight there. */
    readonly onGalleryPressed: (gallery: Gallery) => void;
}

// ---------------------------------------------------------------------------
// View
// ---------------------------------------------------------------------------

/**
 * The map on the wall of the entrance, as a part of the page, with a list of
 * what hangs in each gallery under it. Every gallery is a button. So a
 * visitor can find their way, and read about every artwork, with a keyboard
 * or a screen reader.
 */
export function MuseumMapView({ visit, onGalleryPressed }: MuseumMapViewBindings): Element {
    return (
        <div class="museum-map">
            <div class="museum-map-floors">
                {MAP_FLOORS.map((floor) => <FloorView floor={floor} visit={visit} onGalleryPressed={onGalleryPressed} />)}
            </div>
            {GALLERIES.map((gallery) => (
                <section class="museum-map-artworks">
                    <h2 text={gallery.name} />
                    <dl>{gallery.artworks.map((artwork) => <ArtworkEntryView artwork={artwork} />)}</dl>
                </section>
            ))}
        </div>
    );
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

interface FloorViewBindings extends MuseumMapViewBindings {
    readonly floor: MapFloor;
}

/** One floor. Its parts are placed by how far across it they are, so it can be any width. */
function FloorView({ floor, visit, onGalleryPressed }: FloorViewBindings): Element {
    const { index: mapFloor, area } = floor;
    let arrow: HTMLElement | undefined;
    return (
        <div class="museum-map-floor" style={`aspect-ratio: ${area.width} / ${area.height};`} onRefresh={placeArrow}>
            {/* The shape of the floor, outlined: every part of it, drawn a little larger underneath */}
            {floor.floors.map((rect) => <div class="museum-map-outline" style={toStyle(rect)} />)}
            {floor.floors.map((rect) => <div class="museum-map-surface" style={toStyle(rect)} />)}
            {floor.stairs.map((rect) => <div class="museum-map-stairs" style={toStyle(rect)} />)}
            <h2 class="museum-map-floor-name" style={`top: ${toTop(floor.nameY)};`} text={floor.name} />
            {GALLERIES.map((gallery, index) => ({ gallery, rect: GALLERY_RECTS[index] })).filter(({ gallery }) => findMapFloor(gallery.floor) === mapFloor).map(({ gallery, rect }) => (
                <button
                    type="button"
                    class="museum-map-gallery"
                    style={`${toStyle(rect)} --colour: #${gallery.colour.toString(16).padStart(6, '0')};`}
                    aria-label={`Go to ${gallery.name}`}
                    onClick={() => onGalleryPressed(gallery)}
                >
                    <strong text={gallery.name} />
                </button>
            ))}
            <div class="museum-map-arrow" visible={() => findMapFloor(visit.visitorFloor) === mapFloor} ref={(e) => { arrow = e; }} />
        </div>
    );

    function placeArrow(): void {
        if (arrow === undefined || findMapFloor(visit.visitorFloor) !== mapFloor) return;
        arrow.style.left = toLeft(toMapX(visit.visitorX, mapFloor));
        arrow.style.top = toTop(toMapY(visit.visitorZ, mapFloor));
        arrow.style.rotate = `${visit.visitorHeading.toFixed(3)}rad`;
    }

    function toStyle({ x, y, width, height }: MapRect): string {
        return `left: ${toLeft(x)}; top: ${toTop(y)}; width: ${toPercent(width / area.width)}; height: ${toPercent(height / area.height)};`;
    }

    /** Returns how far across this floor something is. The wall's map shows every floor, and each is on its own here. */
    function toLeft(x: number): string {
        return toPercent((x - area.x) / area.width);
    }

    function toTop(y: number): string {
        return toPercent((y - area.y) / area.height);
    }
}

function ArtworkEntryView({ artwork }: { readonly artwork: Pick<Artwork, 'title' | 'description'> }): Element {
    return (
        <div>
            <dt text={artwork.title} />
            <dd text={artwork.description} />
        </div>
    );
}

function toPercent(share: number): string {
    return `${(share * 100).toFixed(2)}%`;
}
