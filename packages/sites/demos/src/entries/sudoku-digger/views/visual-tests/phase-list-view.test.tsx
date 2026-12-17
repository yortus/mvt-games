import { pixiTest } from 'v-snap/pixi';
import { PhaseListView } from '../phase-list-view';

const SIZE = { width: 160, height: 116, pixelArt: false };
const NAMES = ['Try', 'Seed', 'Fill', 'Dig', 'Shuffle', 'Grade'];

pixiTest('at the start', SIZE, () => PhaseListView({ names: NAMES, current: () => 0 }));
pixiTest('half way through', SIZE, () => PhaseListView({ names: NAMES, current: () => 3 }));
pixiTest('all done', SIZE, () => PhaseListView({ names: NAMES, current: () => NAMES.length }));
