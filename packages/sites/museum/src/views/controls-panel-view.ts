import { Container, Graphics, Text, type TextStyleOptions } from 'pixi.js';
import { setRefresh } from '@mvtjs/pixi';
import { listenToPointer } from '@mvtjs/game-kit/input/pixi';
import type { ArtworkButton, ArtworkChoice, ArtworkControl, ArtworkSlider } from '../artworks';
import { TEXT_FONT } from '../fonts';
import type { ControlsPanelViewModel } from './controls-panel-view-model';

// ---------------------------------------------------------------------------
// Bindings
// ---------------------------------------------------------------------------

export interface ControlsPanelViewBindings {
    /** The artwork's controls, and which one is chosen. A pointer that presses a control chooses it. */
    readonly panel: ControlsPanelViewModel;
    /** Whether the keys work the panel, so it shows which control they'd change. Otherwise it shows which one a pointer is over. */
    readonly isWorkedByKeys: () => boolean;
    /** Whether it's a dark card with pale letters, for a dark gallery. Defaults to false. */
    readonly isDark?: boolean;
}

/** How wide the panel is, in its own pixels. */
export const PANEL_WIDTH = 620;

/** Returns how tall the panel is, in its own pixels. */
export function computePanelHeight({ controls, columnCount }: ControlsPanelViewModel): number {
    return 2 * PADDING + Math.ceil(controls.length / columnCount) * ROW_HEIGHT;
}

// ---------------------------------------------------------------------------
// View
// ---------------------------------------------------------------------------

/** A card with an artwork's controls on it, one under another, or in two columns for a long list of buttons. It looks and works the same beside every artwork. */
export function ControlsPanelView({ panel, isWorkedByKeys, isDark = false }: ControlsPanelViewBindings): Container {
    const { controls, columnCount } = panel;
    const columnWidth = (PANEL_WIDTH - PADDING) / columnCount;
    const colours = isDark ? DARK_COLOURS : PALE_COLOURS;
    const card = new Graphics().rect(0, 0, PANEL_WIDTH, computePanelHeight(panel)).fill(colours.card);
    const highlight = new Graphics().roundRect(PADDING / 2, 0, columnWidth, ROW_HEIGHT, 14).fill(colours.highlight);
    const rows = controls.map((control, index) => {
        const row = createRow(control, colours, PANEL_WIDTH / columnCount, () => panel.choose(index));
        row.position.set((index % columnCount) * (PANEL_WIDTH / columnCount), PADDING + Math.floor(index / columnCount) * ROW_HEIGHT);
        row.eventMode = 'static';
        row.on('pointerenter', () => panel.hover(index));
        row.on('pointerleave', () => {
            if (panel.hoveredIndex === index) panel.hover(undefined);
        });
        return row;
    });
    const view = new Container({ children: [card, highlight, ...rows] });
    setRefresh(view, () => {
        const index = isWorkedByKeys() ? panel.chosenIndex : panel.hoveredIndex;
        highlight.visible = index !== undefined;
        if (index !== undefined) highlight.position.set((index % columnCount) * columnWidth, PADDING + Math.floor(index / columnCount) * ROW_HEIGHT);
    });
    return view;
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

const PADDING = 24;
const ROW_HEIGHT = 136;
/** Where a row's track, options or button are, from side to side. */
const LEFT = 40;
const RIGHT = PANEL_WIDTH - 40;
/** The same for a button in one of two columns, from the side of its column. */
const NARROW_LEFT = 24;
const LABEL_Y = 12;
/** The middle of a row's track or options. */
const MIDDLE_Y = 94;
const KNOB_RADIUS = 23;
const OPTION_HEIGHT = 62;

interface PanelColours {
    readonly card: number;
    readonly highlight: number;
    /** The labels, and the options that aren't chosen. */
    readonly ink: number;
    readonly track: number;
    /** What's filled in: the knob, the chosen option, and a button that's held down. */
    readonly accent: number;
    /** A button that isn't held down. */
    readonly button: number;
}

const PALE_COLOURS: PanelColours = { card: 0xfbfaf6, highlight: 0xe9e4d8, ink: 0x2b2c30, track: 0xc9c3b6, accent: 0x2f6f8f, button: 0x2b2c30 };
const DARK_COLOURS: PanelColours = { card: 0x1b1a22, highlight: 0x2a2935, ink: 0xc4bfb4, track: 0x45434f, accent: 0x4a86a8, button: 0x3a3947 };
const LABEL_STYLE: TextStyleOptions = { fontFamily: TEXT_FONT, fontSize: 38, fontWeight: '600' };
const OPTION_STYLE: TextStyleOptions = { ...LABEL_STYLE, fontSize: 34 };

/** `width` is how wide the row is. Only buttons are ever set out in two columns, so the others fill the panel. */
function createRow(control: ArtworkControl, colours: PanelColours, width: number, onChosen: () => void): Container {
    switch (control.kind) {
        case 'slider':
            return SliderRowView({ control, colours, onChosen });
        case 'choice':
            return ChoiceRowView({ control, colours, onChosen });
        case 'button':
            return ButtonRowView({ control, colours, width, onChosen });
    }
}

/** One of the panel's rows. `onChosen` is called as a pointer presses it. */
interface RowViewBindings<C extends ArtworkControl> {
    readonly control: C;
    readonly colours: PanelColours;
    readonly onChosen: () => void;
}

/** A label, and a track with a knob to drag along it. */
function SliderRowView({ control, colours, onChosen }: RowViewBindings<ArtworkSlider>): Container {
    const { min, max } = control;
    const from = LEFT + KNOB_RADIUS;
    const length = RIGHT - LEFT - 2 * KNOB_RADIUS;
    const track = new Graphics().roundRect(LEFT, MIDDLE_Y - 5, RIGHT - LEFT, 10, 5).fill(colours.track);
    // The round end that the filled part starts from
    track.circle(LEFT + 5, MIDDLE_Y, 5).fill(colours.accent);
    // A pixel long, and stretched as far as the knob
    const filled = new Graphics().rect(0, MIDDLE_Y - 5, 1, 10).fill(colours.accent);
    filled.x = LEFT + 5;
    const knob = new Graphics().circle(0, MIDDLE_Y, KNOB_RADIUS).fill(colours.accent);
    // Presses anywhere in the row count, so a finger doesn't need to land on the knob
    const strip = createPressArea(0, 0, PANEL_WIDTH, ROW_HEIGHT);
    const seek = (x: number): void => control.onValueChanged(min + (max - min) * Math.max(0, Math.min(1, (x - from) / length)));
    listenToPointer({
        target: strip,
        onPressed: (x) => {
            onChosen();
            seek(x);
        },
        onMoved: seek,
    });
    const view = new Container({ children: [createText(control.label, { ...LABEL_STYLE, fill: colours.ink }, LEFT, LABEL_Y), track, filled, knob, strip] });
    setRefresh(view, () => {
        knob.x = from + (length * (control.value() - min)) / (max - min);
        filled.scale.x = knob.x - filled.x;
    });
    return view;
}

/** A label, and every option side by side, with the chosen one filled in. */
function ChoiceRowView({ control, colours, onChosen }: RowViewBindings<ArtworkChoice>): Container {
    const { label, options } = control;
    const view: Container = new Container({ children: [createText(label, { ...LABEL_STYLE, fill: colours.ink }, LEFT, LABEL_Y)] });
    const width = (RIGHT - LEFT) / options.length;
    const top = MIDDLE_Y - OPTION_HEIGHT / 2;
    view.addChild(new Graphics().roundRect(LEFT, top, RIGHT - LEFT, OPTION_HEIGHT, 12).stroke({ color: colours.track, width: 3, alignment: 1 }));
    const chosen = new Graphics().roundRect(0, top, width, OPTION_HEIGHT, 12).fill(colours.accent);
    view.addChild(chosen);
    const texts = options.map((option, index) => {
        const text = createText(option, OPTION_STYLE, LEFT + (index + 0.5) * width, MIDDLE_Y);
        text.anchor.set(0.5);
        // White, and tinted to its colour, so choosing it doesn't draw its letters again
        text.style.fill = 0xffffff;
        const area = createPressArea(LEFT + index * width, 0, width, ROW_HEIGHT);
        listenToPointer({
            target: area,
            onPressed: () => {
                onChosen();
                control.onIndexChanged(index);
            },
        });
        view.addChild(text, area);
        return text;
    });
    setRefresh(view, () => {
        const chosenIndex = control.index();
        chosen.visible = chosenIndex >= 0;
        chosen.x = LEFT + chosenIndex * width;
        for (let i = 0; i < texts.length; i++) texts[i].tint = i === chosenIndex ? 0xffffff : colours.ink;
    });
    return view;
}

/** A button as wide as the row, which is narrower in two columns. */
function ButtonRowView({ control, colours, width, onChosen }: RowViewBindings<ArtworkButton> & { readonly width: number }): Container {
    const side = width === PANEL_WIDTH ? LEFT : NARROW_LEFT;
    const height = 84;
    const top = (ROW_HEIGHT - height) / 2;
    const face = new Graphics().roundRect(side, top, width - 2 * side, height, 12).fill(0xffffff);
    const text = createText(control.label, { ...LABEL_STYLE, fill: 0xffffff }, width / 2, ROW_HEIGHT / 2);
    text.anchor.set(0.5);
    const area = createPressArea(0, 0, width, ROW_HEIGHT);
    // Presentation state: whether a pointer is holding the button down
    let isHeld = false;
    listenToPointer({
        target: area,
        onPressed: () => {
            isHeld = true;
            onChosen();
            control.onPressed();
        },
        onReleased: () => {
            isHeld = false;
        },
    });
    const view = new Container({ children: [face, text, area] });
    setRefresh(view, () => {
        face.tint = isHeld ? colours.accent : colours.button;
    });
    return view;
}

function createText(text: string, style: TextStyleOptions, x: number, y: number): Text {
    return new Text({ text, style, x, y, resolution: 2 });
}

/** Creates a rectangle that can't be seen, for a pointer to press. */
function createPressArea(x: number, y: number, width: number, height: number): Graphics {
    const area = new Graphics().rect(x, y, width, height).fill({ color: 0, alpha: 0 });
    area.cursor = 'pointer';
    return area;
}
