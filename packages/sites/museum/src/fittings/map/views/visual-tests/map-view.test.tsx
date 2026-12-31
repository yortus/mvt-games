import { pixiTest } from 'v-snap/pixi';
import { FIRST_FLOOR, NORTH, WEST } from '../../../../data';
import { MapView } from '../map-view';

pixiTest('on the balcony', () => createMap({ visitorX: -6.5, visitorZ: 5, visitorFloor: FIRST_FLOOR, visitorHeading: NORTH }));
pixiTest('in the corridor', () => createMap({ visitorX: -12, visitorZ: 2, visitorFloor: 0, visitorHeading: WEST }));

function createMap(visit: Parameters<typeof MapView>[0]['visit']): ReturnType<typeof MapView> {
    return MapView({ visit, onGalleryPressed: () => {} });
}
