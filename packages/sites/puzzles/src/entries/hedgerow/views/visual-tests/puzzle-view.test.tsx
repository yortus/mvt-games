import { canvasTest } from 'v-snap';
import { createCameraViewModel } from '../camera-view-model';
import { PuzzleView } from '../puzzle-view';
import { BOARD_HEIGHT, BOARD_MARGIN, BOARD_WIDTH, MOST_SQUARE_SIZE, SCREEN_HEIGHT, SCREEN_WIDTH } from '../view-constants';
import { openToday, type Play, playSome, poseGame, solve } from './hedgerow-poses.test-support';

const SIZE = { width: SCREEN_WIDTH, height: SCREEN_HEIGHT, pixelArt: false };

canvasTest('an easy field, at the start', SIZE, () => pose((model) => openToday(model, 'easy')));
canvasTest('an expert field, at the start, all in view', SIZE, () => pose((model) => openToday(model, 'expert')));
canvasTest('an expert field, zoomed in on its middle', SIZE, () => pose((model) => openToday(model, 'expert'), { zoom: 2.5 }));
// The showcase builds most of the hedge, and crosses out sides near the top
canvasTest('part planted, with sides crossed out', SIZE, () => pose(playSome));

canvasTest('marks that break the rules: a post with three sides of hedge, a dead end, and a loop closed too soon', SIZE, () => pose((model) => {
    openToday(model, 'easy');
    const puzzle = model.puzzle!;
    const { grid } = puzzle.puzzle;
    // Three sides at a post in the middle
    const post = 3 * (grid.cols + 1) + 3;
    for (let i = 0; i < 3; i++) puzzle.mark(grid.postSides[post * 4 + i], 'hedge');
    // A ring round the top left square
    for (let i = 0; i < 4; i++) puzzle.mark(grid.cellSides[i], 'hedge');
    // A dead end at the bottom right post
    const corner = grid.postCount - 1;
    puzzle.mark(grid.postSides[corner * 4], 'hedge');
    puzzle.mark(grid.postSides[corner * 4 + 3], 'cross');
}));

// The field turns green over 1400 ms, from the moment the hedge is finished, and each flower grows over 350 ms as the
// green reaches it
canvasTest('finished, the hedge in blossom and the field partway in flower', SIZE, () => pose((model) => openToday(model, 'easy'), undefined, solve, 900));
canvasTest('finished, the field in full flower', SIZE, () => pose((model) => openToday(model, 'medium'), undefined, solve, 2000));

/**
 * The puzzle's screen after `setUp`, which opens a puzzle, with the camera
 * fitted to it, then zoomed by `zoom` about the window's middle, and after
 * `play`, once the screen is shown, and `ms`.
 */
function pose(setUp: Play, view?: { zoom: number }, play: Play = () => undefined, ms?: number) {
    const camera = createCameraViewModel({ width: BOARD_WIDTH, height: BOARD_HEIGHT, margin: BOARD_MARGIN, mostZoom: MOST_SQUARE_SIZE });
    return poseGame((model) => {
        setUp(model);
        camera.fit(model.puzzle!.puzzle.grid.rows, model.puzzle!.puzzle.grid.cols);
        if (view !== undefined) camera.zoomAt(view.zoom, BOARD_WIDTH / 2, BOARD_HEIGHT / 2);
        return PuzzleView({ model, camera });
    }, play, ms);
}
