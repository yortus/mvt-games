import { canvasTest } from 'v-snap';
import { createCameraViewModel } from '../camera-view-model';
import { PuzzleView } from '../puzzle-view';
import { BOARD_HEIGHT, BOARD_MARGIN, BOARD_WIDTH, MOST_SQUARE_SIZE, SCREEN_HEIGHT, SCREEN_WIDTH } from '../view-constants';
import { openToday, type Play, playSome, poseGame, solve } from './hedgerow-poses.test-support';

const SIZE = { width: SCREEN_WIDTH, height: SCREEN_HEIGHT, pixelArt: false };

canvasTest('an easy field, at the start', SIZE, () => pose((model) => openToday(model, 'easy')));
canvasTest('an expert field, at the start', SIZE, () => pose((model) => openToday(model, 'expert')));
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

// A wave sweeps across the field over 1600 ms, from the moment the hedge is finished, fading it to green as it goes,
// and each flower grows over 900 ms, a little after the wave reaches it. All are open well within 3500 ms
canvasTest('finished, the field partway in flower, its flowers growing', SIZE, () => pose((model) => openToday(model, 'easy'), solve, 1500));
canvasTest('finished, the field in full flower', SIZE, () => pose((model) => openToday(model, 'medium'), solve, 3500));

/**
 * The puzzle's screen after `setUp`, which opens a puzzle, with the camera
 * fitted to it, and after `play`, once the screen is shown, and `ms`.
 */
function pose(setUp: Play, play: Play = () => undefined, ms?: number) {
    const camera = createCameraViewModel({ width: BOARD_WIDTH, height: BOARD_HEIGHT, margin: BOARD_MARGIN, mostZoom: MOST_SQUARE_SIZE });
    return poseGame((model) => {
        setUp(model);
        camera.fit(model.puzzle!.puzzle.grid.rows, model.puzzle!.puzzle.grid.cols);
        return PuzzleView({ model, camera });
    }, play, ms);
}
