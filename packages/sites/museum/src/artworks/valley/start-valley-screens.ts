import type { ArtworkChoice, ArtworkOptions, ArtworkSession, ArtworkSlider } from '../artwork';
import { createDetailModel, DETAIL_LEVELS, type DetailModel, VALLEY_FLIGHT, type ValleyFlightModel } from './models';
import { VALLEY_COLUMNS, VALLEY_FLAT, VALLEY_LIGHT, VALLEY_LINES, VALLEY_WEATHER } from './valley-artworks';
import { ValleyColumnsView, ValleyFlatView, ValleyLightView, ValleyLinesView, ValleyWeatherView } from './views';

// Each of these starts one screen. They all show the same flight, which the
// first of them to start creates.

// ---------------------------------------------------------------------------
// Functions
// ---------------------------------------------------------------------------

export function startValleyLines({ shareModel }: ArtworkOptions): ArtworkSession {
    const flight = shareModel(VALLEY_FLIGHT);
    const detail = createDetailModel();
    return {
        view: ValleyLinesView({ flight, detail: () => detail.level, width: VALLEY_LINES.width, height: VALLEY_LINES.height }),
        controls: [createDetailChoice(detail, 'Lines', ['Few', 'Some', 'Many']), createSpeedSlider(flight)],
        glow: { colour: () => 0x3dff7a, brightness: () => 0.22 },
    };
}

export function startValleyFlat({ shareModel }: ArtworkOptions): ArtworkSession {
    const flight = shareModel(VALLEY_FLIGHT);
    const detail = createDetailModel();
    return {
        view: ValleyFlatView({ flight, detail: () => detail.level, width: VALLEY_FLAT.width, height: VALLEY_FLAT.height }),
        controls: [createDetailChoice(detail, 'Triangles', ['Few', 'Some', 'Many']), createSpeedSlider(flight)],
        ...glowLikeTheSky(flight),
    };
}

export function startValleyColumns({ shareModel }: ArtworkOptions): ArtworkSession {
    const flight = shareModel(VALLEY_FLIGHT);
    const detail = createDetailModel('high');
    return {
        view: ValleyColumnsView({ flight, detail: () => detail.level, width: VALLEY_COLUMNS.width, height: VALLEY_COLUMNS.height }),
        controls: [createDetailChoice(detail, 'Pixels', ['Huge', 'Large', 'Small']), createSunSlider(flight)],
        ...glowLikeTheSky(flight),
    };
}

export function startValleyWeather({ shareModel }: ArtworkOptions): ArtworkSession {
    const flight = shareModel(VALLEY_FLIGHT);
    return {
        view: ValleyWeatherView({ flight, width: VALLEY_WEATHER.width, height: VALLEY_WEATHER.height }),
        controls: [
            { kind: 'slider', label: 'Haze', min: 0, max: 1, value: () => flight.haze, onValueChanged: (value) => { flight.haze = value; } },
            createSunSlider(flight),
        ],
        ...glowLikeTheSky(flight),
    };
}

export function startValleyLight({ shareModel }: ArtworkOptions): ArtworkSession {
    const flight = shareModel(VALLEY_FLIGHT);
    return {
        view: ValleyLightView({ flight, width: VALLEY_LIGHT.width, height: VALLEY_LIGHT.height }),
        controls: [
            createSunSlider(flight),
            { kind: 'slider', label: 'Cloud', min: 0, max: 1, value: () => flight.cloud, onValueChanged: (value) => { flight.cloud = value; } },
        ],
        ...glowLikeTheSky(flight, 3),
    };
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

function createDetailChoice(detail: DetailModel, label: string, options: readonly string[]): ArtworkChoice {
    return {
        kind: 'choice', label, options,
        index: () => DETAIL_LEVELS.indexOf(detail.level),
        onIndexChanged: (index) => { detail.level = DETAIL_LEVELS[index]; },
    };
}

function createSpeedSlider(flight: ValleyFlightModel): ArtworkSlider {
    return {
        kind: 'slider', label: 'Speed (all screens)', min: 0, max: 1,
        value: () => flight.speed,
        onValueChanged: (value) => { flight.speed = value; },
    };
}

function createSunSlider(flight: ValleyFlightModel): ArtworkSlider {
    return {
        kind: 'slider', label: 'Sun (all screens)', min: 0, max: 1,
        value: () => flight.dayTime,
        onValueChanged: (value) => { flight.dayTime = value; },
    };
}

/** Returns the light that a screen gives off: gold when the sun is low, and pale blue when it's high. A larger screen has more `strength`. */
function glowLikeTheSky(flight: ValleyFlightModel, strength = 1.3): Pick<ArtworkSession, 'glow'> {
    const findHeight = (): number => Math.max(0, Math.min(1, flight.sun[1] / 0.45));
    return {
        glow: {
            colour: () => {
                const high = findHeight();
                return (Math.round(255 - 75 * high) << 16) | (Math.round(168 + 44 * high) << 8) | Math.round(112 + 143 * high);
            },
            brightness: () => strength * (0.2 + 0.4 * findHeight()),
        },
    };
}
