/** @jsxImportSource @mvtjs/html */

import { htmlTest } from 'v-snap';
import { FIRST_FLOOR, WEST } from '../../data';
import { MuseumMapView } from '../museum-map-view';

// The lower floor is below the other two, which are side by side, or one above the other on a phone
htmlTest('on the balcony', { width: 760, height: 652 }, () => createMap(760));
htmlTest('on a phone', { viewport: { width: 400, height: 800 }, width: 270, height: 780 }, () => createMap(270));

function createMap(width: number): Element {
    return (
        // The menu's own classes, which the map takes its text and its buttons from
        <div class="museum-page" style={`position: relative; width: ${width}px;`}>
            <div class="museum-menu museum-menu-map" style="max-height: none; padding: 0;">
                <MuseumMapView visit={{ visitorX: -6.5, visitorZ: 5, visitorFloor: FIRST_FLOOR, visitorHeading: WEST }} onGalleryPressed={() => {}} />
            </div>
        </div>
    );
}
