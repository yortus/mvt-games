import { Container, Text } from 'pixi.js';
import { setRefresh } from '@mvtjs/pixi';
import { createLinesPicture, createShaderPicture } from '../../shared';
import { COURSE_COUNT, MAX_POINTS, type RiverModel } from '../models';

// ---------------------------------------------------------------------------
// Bindings
// ---------------------------------------------------------------------------

export interface RiverViewBindings {
    readonly model: Pick<RiverModel, 'course' | 'oldCourses' | 'coursesLeft' | 'years' | 'version'>;
    readonly riverWidth: number;
    readonly width: number;
    readonly height: number;
}

// ---------------------------------------------------------------------------
// View
// ---------------------------------------------------------------------------

/** Draws the valley as an old printed map: the river's past courses in soft inks, one over another, and the river as it is now on top. */
export function RiverView({ model, riverWidth, width, height }: RiverViewBindings): Container {
    const paper = createShaderPicture({ name: 'river-paper', width, height, fragment: PAPER });
    // Each course goes down twice: a dark line, and then a narrower one in its own ink on top
    const oldPaths = new Float32Array(COURSE_COUNT * 2 * MAX_POINTS * 2 + 2);
    const old = createLinesPicture({
        name: 'river-old', lineCount: COURSE_COUNT * 2 * MAX_POINTS, paths: { aCourse: oldPaths }, hasRoundEnds: true,
        numbers: ['uDepth', 'uWide', 'uCoursesLeft'], place: PLACE_OLD,
    });
    const banks = createLinesPicture({
        name: 'river-banks', lineCount: MAX_POINTS - 1, paths: { aCourse: model.course }, hasRoundEnds: true, numbers: ['uDepth', 'uWide'], place: PLACE_BANKS,
    });
    const water = createLinesPicture({
        name: 'river-water', lineCount: MAX_POINTS - 1, paths: { aCourse: model.course }, hasRoundEnds: true, numbers: ['uDepth', 'uWide'], place: PLACE_WATER,
    });
    for (const each of [old, banks, water]) {
        each.setNumber('uDepth', height);
        each.setNumber('uWide', riverWidth * height);
        each.apply();
    }
    const caption = new Text({
        text: '', x: width - 16, y: height - 12, anchor: 1, resolution: 2,
        style: { fontFamily: 'Georgia, serif', fontStyle: 'italic', fontSize: 17, fill: 0x4a3826 },
    });
    const view = new Container({ children: [paper.view, old.view, banks.view, water.view, caption] });
    let drawnVersion = -1;
    let drawnCourses = -1;
    let drawnDecade = -1;
    setRefresh(view, () => {
        const { version, coursesLeft, years } = model;
        if (version === drawnVersion) return;
        drawnVersion = version;
        banks.resend('aCourse');
        water.resend('aCourse');
        const decade = Math.floor(years / 10);
        if (decade !== drawnDecade) {
            drawnDecade = decade;
            caption.text = `Year ${(decade * 10).toLocaleString('en')}`;
        }
        // A river that has started again has a past to forget, though it has left no courses yet
        if (coursesLeft === drawnCourses && coursesLeft !== 0) return;
        drawnCourses = coursesLeft;
        const size = MAX_POINTS * 2;
        for (let i = 0; i < COURSE_COUNT; i++) {
            const from = i * size;
            for (let j = 0; j < size; j++) {
                oldPaths[2 * from + j] = model.oldCourses[from + j];
                oldPaths[2 * from + size + j] = model.oldCourses[from + j];
            }
        }
        old.resend('aCourse');
        old.setNumber('uCoursesLeft', coursesLeft);
        old.apply();
    });
    return view;
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

const PAPER = `
float speck(vec2 cell) {
    return fract(sin(dot(cell, vec2(127.1, 311.7))) * 43758.5453);
}

float cloud(vec2 at) {
    vec2 cell = floor(at);
    vec2 part = fract(at);
    part = part * part * (3.0 - 2.0 * part);
    return mix(mix(speck(cell), speck(cell + vec2(1.0, 0.0)), part.x), mix(speck(cell + vec2(0.0, 1.0)), speck(cell + 1.0), part.x), part.y);
}

vec3 paint(vec2 at) {
    vec3 colour = vec3(0.925, 0.880, 0.775);
    colour *= 0.95 + 0.05 * cloud(at * 5.0) + 0.03 * cloud(at * 90.0);
    // The survey's square miles, in faint ink
    vec2 square = abs(fract(at * vec2(8.0, 6.0)) - 0.5);
    float line = smoothstep(0.492, 0.498, max(square.x, square.y));
    return mix(colour, vec3(0.60, 0.50, 0.38), 0.35 * line);
}
`;

const PLACE_OLD = `
const float POINTS = ${MAX_POINTS}.0;
const float COURSES = ${COURSE_COUNT}.0;

void placeLine(float line, float end, out vec2 from, out vec2 to, out float width, out vec4 colour) {
    float layer = floor(line / POINTS);
    float place = floor(layer / 2.0);
    float isInk = mod(layer, 2.0);
    from = aCourseFrom * uDepth;
    to = aCourseTo * uDepth;
    // From the end of one course to the start of the next isn't river, and neither is a list's repeated end
    if (mod(line, POINTS) > POINTS - 1.5 || uCoursesLeft - (COURSES - 1.0 - place) < 0.5) {
        from = vec2(-99.0);
        to = from;
    }
    width = mix(uWide * 1.16, uWide * 0.98, isInk);
    vec3 inks[6] = vec3[6](vec3(0.80, 0.42, 0.33), vec3(0.93, 0.76, 0.44), vec3(0.47, 0.62, 0.50), vec3(0.86, 0.58, 0.55), vec3(0.62, 0.68, 0.47), vec3(0.52, 0.62, 0.70));
    float number = uCoursesLeft - (COURSES - 1.0 - place);
    vec3 ink = inks[int(mod(number, 6.0))];
    float age = 1.0 - place / (COURSES - 1.0);
    vec3 paper = vec3(0.90, 0.85, 0.74);
    colour = vec4(mix(mix(vec3(0.40, 0.30, 0.22), ink, isInk), paper, 0.10 + 0.62 * age), 1.0);
}
`;

const PLACE_BANKS = `
void placeLine(float line, float end, out vec2 from, out vec2 to, out float width, out vec4 colour) {
    from = aCourseFrom * uDepth;
    to = aCourseTo * uDepth;
    width = uWide * 1.35;
    colour = vec4(0.16, 0.20, 0.27, 1.0);
}
`;

const PLACE_WATER = `
void placeLine(float line, float end, out vec2 from, out vec2 to, out float width, out vec4 colour) {
    from = aCourseFrom * uDepth;
    to = aCourseTo * uDepth;
    width = uWide * 1.10;
    colour = vec4(0.93, 0.97, 0.97, 1.0);
}
`;
