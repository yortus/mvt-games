// A visual test file without reference images. The draw command must not write any.
import { canvasTest } from 'v-snap';
import { drawBadge } from '../draw-badge';

canvasTest('wide', () => drawBadge(300, 40));
canvasTest('tall', () => drawBadge(40, 300));
