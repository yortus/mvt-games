/** @jsxImportSource @mvtjs/html */

import { htmlTest } from 'v-snap';
import { refreshView } from '@mvtjs/html';
import { CloserLookView } from '../closer-look-view';

const WIDTH = 720;
const HEIGHT = 340;

// On a phone on its side, with the label open
htmlTest('label open on a phone', { viewport: { width: WIDTH, height: HEIGHT }, width: WIDTH, height: HEIGHT }, () => {
    const artwork = { title: 'Water, Falling', description: 'Every drop follows the same rule, and no two of them land together. Watch the edge of the pool.' };
    const view = (
        <div style={`position: relative; width: ${WIDTH}px; height: ${HEIGHT}px; background: #d9d4c8;`}>
            <CloserLookView isOffered={() => false} artwork={() => artwork} isSmallScreen={true} onSteppedUp={() => {}} onSteppedBack={() => {}} />
        </div>
    );
    refreshView(view);
    view.querySelector('button')?.click();
    return view;
});
