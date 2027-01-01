/** @jsxImportSource @mvtjs/html */

// ---------------------------------------------------------------------------
// Bindings
// ---------------------------------------------------------------------------

export interface VolumeSliderViewBindings {
    /** What the slider sets the volume of. */
    readonly label: string;
    /** The volume, from 0 to 1. The slider shows it in tenths. */
    readonly volume: () => number;
    /** The visitor moved the slider to a new volume, in tenths. */
    readonly onChanged: (volume: number) => void;
}

// ---------------------------------------------------------------------------
// View
// ---------------------------------------------------------------------------

/** A volume slider, with its name beside it. All the way to the left is off. */
export function VolumeSliderView({ label, volume, onChanged }: VolumeSliderViewBindings): Element {
    return (
        <label class="museum-menu-volume">
            <span text={label} />
            <input
                type="range"
                min="0"
                max={String(STEPS)}
                step="1"
                valueAsNumber={toStep}
                aria-valuetext={() => (toStep() === 0 ? 'Off' : `${toStep()} of ${STEPS}`)}
                onInput={(e) => onChanged((e.currentTarget as HTMLInputElement).valueAsNumber / STEPS)}
            />
        </label>
    );

    function toStep(): number {
        return Math.round(volume() * STEPS);
    }
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** How many steps the slider has above off. */
const STEPS = 10;
