import type { ArtworkControl } from '../artworks';

// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

/**
 * An artwork's controls, and which one the visitor is at. A pointer is over
 * one, or over none. For the keys, one control is chosen at a time. Up and
 * down move to another, left and right change the chosen one, and a press
 * works a button. A long list of buttons is in two columns, and then left and
 * right move from one column to the other. It's presentation state: what each control is
 * set to belongs to the artwork's model.
 */
export interface ControlsPanelViewModel {
    readonly controls: readonly ArtworkControl[];
    /** How many controls are side by side: 1, or 2 for a long list of buttons. They're in order along each row, and then down. */
    readonly columnCount: number;
    readonly chosenIndex: number;
    /** The control that a pointer is over, if it's over one. */
    readonly hoveredIndex: number | undefined;
    /** Whether the visitor has used any of them yet. */
    readonly isUsed: boolean;
    /** A pointer has moved over the control at `index`, or off them all. */
    readonly hover: (index: number | undefined) => void;
    /** Chooses the control at `index`, such as the one a pointer has just pressed. */
    readonly choose: (index: number) => void;
    /** Moves `steps` rows down, or up for less than 0, and stops at either end. */
    readonly moveBy: (steps: number) => void;
    /** Moves a slider along by `steps`, or chooses the option that many along. From a button, it moves along the row, if there's another beside it. */
    readonly changeBy: (steps: number) => void;
    /** Presses the chosen control, if it's a button. */
    readonly press: () => void;
}

// ---------------------------------------------------------------------------
// Factory
// ---------------------------------------------------------------------------

export function createControlsPanelViewModel(controls: readonly ArtworkControl[]): ControlsPanelViewModel {
    const columnCount = controls.length > MOST_ROWS && controls.every(({ kind }) => kind === 'button') ? 2 : 1;
    let chosenIndex = 0;
    let hoveredIndex: number | undefined;
    let isUsed = false;
    return {
        controls,
        columnCount,
        get chosenIndex() {
            return chosenIndex;
        },
        get hoveredIndex() {
            return hoveredIndex;
        },
        get isUsed() {
            return isUsed;
        },
        hover(index) {
            hoveredIndex = index;
        },
        choose(index) {
            chosenIndex = index;
            isUsed = true;
        },
        moveBy(steps) {
            const column = chosenIndex % columnCount;
            const lastRow = Math.floor((controls.length - 1 - column) / columnCount);
            chosenIndex = clamp(Math.floor(chosenIndex / columnCount) + steps, 0, lastRow) * columnCount + column;
        },
        changeBy(steps) {
            const control = controls[chosenIndex];
            if (control.kind === 'slider') {
                const { min, max, value, onValueChanged } = control;
                onValueChanged(clamp(value() + ((max - min) * steps) / SLIDER_STEPS, min, max));
            }
            else if (control.kind === 'choice') {
                control.onIndexChanged(clamp(control.index() + steps, 0, control.options.length - 1));
            }
            else {
                const start = chosenIndex - (chosenIndex % columnCount);
                chosenIndex = clamp(chosenIndex + steps, start, Math.min(start + columnCount, controls.length) - 1);
            }
        },
        press() {
            const control = controls[chosenIndex];
            if (control.kind === 'button') control.onPressed();
        },
    };
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** Any more buttons than this are in two columns. In one, they'd reach up to the artwork's label. */
const MOST_ROWS = 6;
/** How many steps take a slider from one end to the other. */
const SLIDER_STEPS = 20;

function clamp(value: number, min: number, max: number): number {
    return Math.max(min, Math.min(max, value));
}
