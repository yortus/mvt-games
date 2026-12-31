import { Container, Graphics, Text } from 'pixi.js';
import { listenToPointer } from '@mvtjs/game-kit/input/pixi';
import { setRefresh } from '@mvtjs/pixi';
import type { Visit } from '../../../artworks';
import { GALLERIES, type Gallery } from '../../../data';
import { SIGN_FONT, TEXT_FONT } from '../../../fonts';
import { findMapFloor, MAP_FLOORS, MAP_GALLERIES, MAP_HEIGHT, MAP_WIDTH, type MapGallery, toMapX, toMapY } from '../../../map';

// ---------------------------------------------------------------------------
// Bindings
// ---------------------------------------------------------------------------

export interface MapViewBindings {
    /** Where the visitor is. */
    readonly visit: Pick<Visit, 'visitorX' | 'visitorZ' | 'visitorFloor' | 'visitorHeading'>;
    readonly onGalleryPressed: (gallery: Gallery) => void;
}

// ---------------------------------------------------------------------------
// View
// ---------------------------------------------------------------------------

/** Draws every floor, with each gallery in its own colour, and an arrow where the visitor is. */
export function MapView({ visit, onGalleryPressed }: MapViewBindings): Container {
    const plan = new Graphics().rect(0, 0, MAP_WIDTH, MAP_HEIGHT).fill(PAPER);
    for (const { shapes, steps } of MAP_FLOORS) {
        // The floor's outline is every part of it, drawn a little larger, underneath
        for (const shape of shapes) plan.poly([...shape]).stroke({ width: 2 * OUTLINE_WIDTH + SEAM_WIDTH, color: INK, join: 'round' });
        for (const shape of shapes) plan.poly([...shape]).fill(FLOOR).stroke({ width: SEAM_WIDTH, color: FLOOR, join: 'round' });
        for (const [fromX, fromY, toX, toY] of steps) plan.moveTo(fromX, fromY).lineTo(toX, toY).stroke({ width: 1.3, color: STAIR });
    }
    const view: Container = new Container({ children: [plan] });
    for (const { name, nameX, nameY } of MAP_FLOORS) view.addChild(new Text({ text: name, x: nameX, y: nameY, anchor: 0.5, resolution: 2, style: { fontFamily: SIGN_FONT, fontSize: 26, fill: INK } }));
    GALLERIES.forEach((gallery, index) => view.addChild(GalleryView({ gallery, place: MAP_GALLERIES[index], onPressed: () => onGalleryPressed(gallery) })));

    const arrow = new Graphics().circle(0, 0, 13).fill(INK).poly([9, 0, -6, 6.5, -3, 0, -6, -6.5]).fill(0xffffff);
    view.addChild(arrow);
    setRefresh(view, () => {
        const mapFloor = findMapFloor(visit.visitorFloor);
        arrow.position.set(toMapX(visit.visitorX, mapFloor), toMapY(visit.visitorZ, mapFloor));
        arrow.rotation = visit.visitorHeading;
    });
    return view;
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

const PAPER = 0xf4efe3;
const FLOOR = 0xffffff;
const INK = 0x2b2c30;
const STAIR = 0xa9a294;
const OUTLINE_WIDTH = 2;
/** A thin edge in a shape's own colour, so that no seam shows where two of them meet. */
const SEAM_WIDTH = 1;

const NAME_SIZE = 18;

interface GalleryViewBindings {
    readonly gallery: Gallery;
    readonly place: MapGallery;
    readonly onPressed: () => void;
}

/** A gallery on the map, in its own colour. */
function GalleryView({ gallery, place, onPressed }: GalleryViewBindings): Container {
    const { name, colour } = gallery;
    const floor = new Graphics();
    for (const shape of place.shapes) floor.poly([...shape]).fill(colour).stroke({ width: SEAM_WIDTH, color: colour, join: 'round' });
    const label = new Text({ text: name, x: place.nameX, y: place.nameY, anchor: 0.5, resolution: 2, style: { fontFamily: TEXT_FONT, fontSize: NAME_SIZE, fontWeight: '600', fill: 0xffffff } });
    // A long name is made to fit the widest part of its gallery
    label.scale = Math.min(1, (place.area.width - 8) / label.width);
    const view = new Container({ children: [floor, label] });
    view.cursor = 'pointer';
    listenToPointer({ target: view, onPressed });
    return view;
}
