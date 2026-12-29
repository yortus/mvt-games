import { Container, Graphics, Text } from 'pixi.js';
import { listenToPointer } from '@mvtjs/game-kit/input/pixi';
import { setRefresh } from '@mvtjs/pixi';
import type { Visit } from '../../../artworks';
import { GALLERIES, type Gallery } from '../../../data';
import { findMapFloor, GALLERY_RECTS, MAP_FLOORS, MAP_HEIGHT, MAP_WIDTH, type MapRect, toMapX, toMapY } from '../../../map';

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
    for (const { floors, stairs } of MAP_FLOORS) {
        // The floor's outline is every part of it, drawn a little larger, underneath
        for (const rect of floors) addRect(plan, rect, OUTLINE_WIDTH).fill(INK);
        for (const rect of floors) addRect(plan, rect, 0).fill(FLOOR);
        for (const rect of stairs) {
            addRect(plan, rect, 0).fill(FLOOR);
            for (let y = rect.y + 2; y < rect.y + rect.height; y += 5) plan.rect(rect.x, y, rect.width, 1.5).fill(STAIR);
        }
    }
    const view: Container = new Container({ children: [plan] });
    for (const { name, nameX, nameY } of MAP_FLOORS) view.addChild(createText(name, nameX, nameY, 26, INK));
    GALLERIES.forEach((gallery, index) => view.addChild(GalleryView({ gallery, rect: GALLERY_RECTS[index], onPressed: () => onGalleryPressed(gallery) })));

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
const OUTLINE_WIDTH = 2.5;

interface GalleryViewBindings {
    readonly gallery: Gallery;
    readonly rect: MapRect;
    readonly onPressed: () => void;
}

/** A gallery on the map, in its own colour. */
function GalleryView({ gallery, rect, onPressed }: GalleryViewBindings): Container {
    const { name, colour } = gallery;
    const { x, y, width, height } = rect;
    const box = new Graphics().rect(x, y, width, height).fill(colour);
    const view = new Container({
        children: [box, createText(name, x + width / 2, y + height / 2, name.length > 10 ? 16 : width < 90 ? 17 : 20, 0xffffff)],
    });
    view.cursor = 'pointer';
    listenToPointer({ target: view, onPressed });
    return view;
}

function addRect(graphics: Graphics, { x, y, width, height }: MapRect, margin: number): Graphics {
    return graphics.rect(x - margin, y - margin, width + 2 * margin, height + 2 * margin);
}

function createText(text: string, x: number, y: number, fontSize: number, fill: number): Text {
    return new Text({ text, x, y, anchor: 0.5, resolution: 2, style: { fontFamily: 'system-ui, sans-serif', fontSize, fontWeight: '600', fill } });
}
