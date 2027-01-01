import { pixiTest } from 'v-snap/pixi';
import { HelpView } from '../help-view';

const WALL_COLOUR = 0xe4e1da;

// On a page half as tall again as the view, as a laptop's is, so the help is smaller in the view
pixiTest('two lines, in the corner of a large page', { width: 480, height: 120, background: WALL_COLOUR }, () => (
    HelpView({ help: () => 'Click to look around with the mouse\nUse the arrow keys or WASD to walk', viewWidth: () => 480, viewHeight: 120, pageScale: () => 1.5, hasTouchPad: false })
));

// On a phone held upright, where there's only room beside the touch pad
pixiTest('beside a touch pad on a narrow page', { width: 250, height: 180, background: WALL_COLOUR }, () => (
    HelpView({ help: () => 'Tap or drag the picture, or try its controls', viewWidth: () => 250, viewHeight: 180, pageScale: () => 1.4, hasTouchPad: true })
));
