/** @jsxImportSource @mvtjs/html */

import './sound-offer-view.css';

// ---------------------------------------------------------------------------
// Bindings
// ---------------------------------------------------------------------------

export interface SoundOfferViewBindings {
    /** Whether the visitor is somewhere with things to hear, with the sound off. */
    readonly isOffered: () => boolean;
    /** The visitor pressed the button. */
    readonly onAccepted: () => void;
}

// ---------------------------------------------------------------------------
// View
// ---------------------------------------------------------------------------

/** A button that turns the sound on, which shows where the exhibits are meant to be heard. A phone's sound starts off. */
export function SoundOfferView({ isOffered, onAccepted }: SoundOfferViewBindings): Element {
    return (
        <div class="sound-offer" visible={isOffered}>
            <button type="button" onClick={onAccepted} text="Turn sound on (M)" />
        </div>
    );
}
