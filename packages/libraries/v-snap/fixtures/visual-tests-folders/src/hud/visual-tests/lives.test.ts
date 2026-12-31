import { Graphics } from 'pixi.js';
import { describe } from 'vitest';
import { pixiTest } from 'v-snap/pixi';

describe('Lives', () => {
    pixiTest('three left', () => new Graphics().circle(6, 6, 5).circle(20, 6, 5).circle(34, 6, 5).fill(0xff4f8b));
});
