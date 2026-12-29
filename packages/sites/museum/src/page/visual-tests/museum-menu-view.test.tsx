/** @jsxImportSource @mvtjs/html */

import { htmlTest } from 'v-snap';
import { NORTH } from '../../data';
import { MuseumMenuView } from '../museum-menu-view';

const WIDTH = 520;
const HEIGHT = 720;
const SIZE = { viewport: { width: WIDTH, height: HEIGHT }, width: WIDTH, height: HEIGHT };

// The menu, with the museum darkened behind it
htmlTest('open', SIZE, () => createMenuOverMuseum(true));

// The button that opens the menu, in the corner
htmlTest('closed', SIZE, () => createMenuOverMuseum(false));

/** The view, over a flat stand-in for the museum. */
function createMenuOverMuseum(isOpen: boolean): Element {
    return (
        <div style={`position: relative; width: ${WIDTH}px; height: ${HEIGHT}px; background: #d9d4c8;`}>
            <MuseumMenuView
                isOpen={() => isOpen}
                visit={{ visitorX: 0, visitorZ: 0, visitorFloor: 0, visitorHeading: NORTH, ticket: 1234, hasTicket: true }}
                link={() => 'https://example.com/museum/?ticket=1234'}
                isPerformanceShown={() => false}
                onOpened={() => {}}
                onClosed={() => {}}
                onGalleryPressed={() => {}}
                onPerformanceToggled={() => {}}
                isMuted={() => false}
                roomsVolume={() => 0.5}
                footstepsVolume={() => 0.3}
                onSoundToggled={() => {}}
                onRoomsVolumeChanged={() => {}}
                onFootstepsVolumeChanged={() => {}}
            />
        </div>
    );
}
