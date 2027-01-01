/** @jsxImportSource @mvtjs/html */

import type { Artwork, Visit } from '../artworks';
import { GALLERIES, type Gallery, HUNG_ARTWORKS } from '../data';
import { findMapFloor, MAP_FLOORS, MAP_GALLERIES, type MapFloor, type MapGallery, type MapShape, toMapX, toMapY } from '../map';
import { LoanCreditView } from './loan-credit-view';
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
 * what hangs in each gallery and along the corridors under it. Every gallery is a button. So a
 * visitor can find their way, and read about every artwork, with a keyboard
 * or a screen reader.
 */
export function MuseumMapView({ visit, onGalleryPressed }: MuseumMapViewBindings): Element {
    return (
        <div class="museum-map">
            <div class="museum-map-floors">
                {MAP_FLOORS.map((floor) => <FloorView floor={floor} visit={visit} onGalleryPressed={onGalleryPressed} />)}
            </div>
            {GALLERIES.map(({ name, artworks }) => <ArtworkListView name={name} artworks={artworks} />)}
            <ArtworkListView name="Along the corridors" artworks={LOANS} />
        </div>
    );
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** The real works, by other artists, which hang in the corridors. */
const LOANS: readonly Artwork[] = HUNG_ARTWORKS.filter(({ artwork }) => artwork.loan !== undefined).map(({ artwork }) => artwork);

interface FloorViewBindings extends MuseumMapViewBindings {
    readonly floor: MapFloor;
}

/** One floor. Its parts are placed by how far across it they are, so it can be any width. */
function FloorView({ floor, visit, onGalleryPressed }: FloorViewBindings): Element {
    const { index: mapFloor, area } = floor;
    let arrow: HTMLElement | undefined;
    return (
        <div class="museum-map-floor" style={`aspect-ratio: ${area.width} / ${area.height}; background-image: url("${drawFloor(floor)}");`} onRefresh={placeArrow}>
            <h2 class="museum-map-floor-name" style={`top: ${toTop(floor.nameY)};`} text={floor.name} />
            {GALLERIES.map((gallery, index) => ({ gallery, place: MAP_GALLERIES[index] })).filter(({ place }) => place.floor === mapFloor).map(({ gallery, place }) => (
                <button
                    type="button"
                    class={place.area.height > 2 * place.area.width ? 'museum-map-gallery is-tall' : 'museum-map-gallery'}
                    style={`${toStyle(place)} --colour: #${gallery.colour.toString(16).padStart(6, '0')};`}
                    aria-label={`Go to ${gallery.name}`}
                    onClick={() => onGalleryPressed(gallery)}
                >
                    <strong style={toNameStyle(place)} text={gallery.name} />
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

    /** Places a gallery's button, and cuts it to the gallery's shape. */
    function toStyle({ shapes, area: { x, y, width, height } }: MapGallery): string {
        const corners = joinShapes(shapes).map((at, i) => toPercent(i % 2 === 0 ? (at - x) / width : (at - y) / height));
        const points = corners.filter((_, i) => i % 2 === 0).map((left, i) => `${left} ${corners[i * 2 + 1]}`);
        return `left: ${toLeft(x)}; top: ${toTop(y)}; width: ${toPercent(width / area.width)}; height: ${toPercent(height / area.height)}; clip-path: polygon(${points.join(', ')});`;
    }

    function toNameStyle({ nameX, nameY, area: { x, y, width, height } }: MapGallery): string {
        return `left: ${toPercent((nameX - x) / width)}; top: ${toPercent((nameY - y) / height)};`;
    }

    /** Returns how far across this floor something is. The wall's map shows every floor, and each is on its own here. */
    function toLeft(x: number): string {
        return toPercent((x - area.x) / area.width);
    }

    function toTop(y: number): string {
        return toPercent((y - area.y) / area.height);
    }
}

function ArtworkListView({ name, artworks }: { readonly name: string; readonly artworks: readonly Artwork[] }): Element {
    return (
        <section class="museum-map-artworks">
            <h2 text={name} />
            <dl>
                {artworks.map(({ title, description, loan }) => (
                    <div>
                        <dt text={title} />
                        <dd>
                            <span text={description} />
                            {loan === undefined ? undefined : <LoanCreditView loan={loan} />}
                        </dd>
                    </div>
                ))}
            </dl>
        </section>
    );
}

/** Draws a floor's shape, with its outline and its stairs, and returns the picture's address. */
function drawFloor({ area, shapes, steps }: MapFloor): string {
    const outlines = shapes.map((shape) => `<path d="M${shape.join(' ')}Z"/>`).join('');
    const lines = steps.map(([fromX, fromY, toX, toY]) => `M${fromX} ${fromY}L${toX} ${toY}`).join('');
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${area.x} ${area.y} ${area.width} ${area.height}" stroke-linejoin="round">`
        + `<g stroke="#2b2c30" stroke-width="5">${outlines}</g><g fill="#fff" stroke="#fff">${outlines}</g><path stroke="#a9a294" stroke-width="1.3" d="${lines}"/></svg>`;
    return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

/** Joins several shapes into one, since a clip path has only one. It goes from each back to the first by the way that it came, so what joins them has no width. */
function joinShapes(shapes: readonly MapShape[]): number[] {
    const [startX, startY] = shapes[0];
    return shapes.flatMap((shape) => [startX, startY, ...shape, shape[0], shape[1], startX, startY]);
}

function toPercent(share: number): string {
    return `${(share * 100).toFixed(2)}%`;
}
