import { canvasTest } from 'v-snap';
import type { GameModel } from '../../models';
import { createCameraViewModel } from '../camera-view-model';
import { PuzzleView } from '../puzzle-view';
import { BOARD_HEIGHT, BOARD_MARGIN, BOARD_WIDTH, MOST_SQUARE_SIZE, SCREEN_HEIGHT, SCREEN_WIDTH } from '../view-constants';
import { openToday, type Play, playSome, poseGame, solve } from './archipelago-poses.test-support';

const SIZE = { width: SCREEN_WIDTH, height: SCREEN_HEIGHT, pixelArt: false };

canvasTest('an easy sea, at the start', SIZE, () => pose((model) => openToday(model, 'easy')));
canvasTest('an expert sea, at the start, all in view', SIZE, () => pose((model) => openToday(model, 'expert')));
canvasTest('an expert sea, zoomed in on its middle', SIZE, () => pose((model) => openToday(model, 'expert'), { zoom: 2.5 }));
// The showcase builds the bridges out from the first island, over most of the sea
canvasTest('part bridged', SIZE, () => pose(playSome));
canvasTest('bridges that break the rules: an island with too many, bridges that cross, and a group cut off', SIZE, () => pose(breakRules));

// The cars appear over 1400 ms, from the moment the last bridge is built, so by 2000 they are all driving about
canvasTest('finished, the cars driving about', SIZE, () => pose((model) => openToday(model, 'easy'), undefined, solve, 2000));

/**
 * Opens today's hard sea, and breaks each rule once, where its islands
 * allow: two bridges that cross, the first two islands joined until both
 * are full, which cuts them off, and too many bridges on the first island
 * with two links or more that the others leave alone.
 */
function breakRules(model: GameModel): void {
    openToday(model, 'hard');
    const puzzle = model.puzzle!;
    const { chart } = puzzle.puzzle;
    const { clues, linkCount, linkIslandA, linkIslandB, islandLinks, crossStarts, crossLinks } = chart;
    const used = new Set<number>();
    const use = (link: number): void => {
        used.add(linkIslandA[link]);
        used.add(linkIslandB[link]);
    };

    // The first link that crosses another
    for (let link = 0; link < linkCount; link++) {
        if (crossStarts[link + 1] === crossStarts[link]) continue;
        const other = crossLinks[crossStarts[link]];
        puzzle.setBridges(link, 1);
        puzzle.setBridges(other, 1);
        use(link);
        use(other);
        break;
    }
    // Two islands with the same number, 1 or 2, joined until both are full
    for (let link = 0; link < linkCount; link++) {
        const a = linkIslandA[link];
        const b = linkIslandB[link];
        if (used.has(a) || used.has(b) || clues[a] !== clues[b] || clues[a] > 2) continue;
        puzzle.setBridges(link, clues[a]);
        use(link);
        break;
    }
    // A 1 with two bridges
    for (let island = 0; island < chart.islandCount; island++) {
        if (used.has(island) || clues[island] !== 1) continue;
        const links = [0, 1, 2, 3].map((i) => islandLinks[island * 4 + i]).filter((link) => link >= 0);
        if (links.length < 2 || links.some((link) => used.has(linkIslandA[link]) || used.has(linkIslandB[link]))) continue;
        puzzle.setBridges(links[0], 1);
        puzzle.setBridges(links[1], 1);
        break;
    }
}

/**
 * The puzzle's screen after `setUp`, which opens a puzzle, with the camera
 * fitted to it, then zoomed by `zoom` about the window's middle, and after
 * `play`, once the screen is shown, and `ms`.
 */
function pose(setUp: Play, view?: { zoom: number }, play: Play = () => undefined, ms?: number) {
    const camera = createCameraViewModel({ width: BOARD_WIDTH, height: BOARD_HEIGHT, margin: BOARD_MARGIN, mostZoom: MOST_SQUARE_SIZE });
    return poseGame((model) => {
        setUp(model);
        camera.fit(model.puzzle!.puzzle.chart.rows, model.puzzle!.puzzle.chart.cols);
        if (view !== undefined) camera.zoomAt(view.zoom, BOARD_WIDTH / 2, BOARD_HEIGHT / 2);
        return PuzzleView({ model, camera, drivingSide: 'left' });
    }, play, ms);
}
