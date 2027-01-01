/** @jsxImportSource @mvtjs/html */

import type { LoanDetails } from '../artworks';

// ---------------------------------------------------------------------------
// Bindings
// ---------------------------------------------------------------------------

export interface LoanCreditViewBindings {
    readonly loan: LoanDetails;
}

// ---------------------------------------------------------------------------
// View
// ---------------------------------------------------------------------------

/** Who made a real work and who took its photo, with links to the photo's licence and to where it came from. */
export function LoanCreditView({ loan: { maker, made, photo, licence, licenceUrl, source, sourceUrl, change } }: LoanCreditViewBindings): Element {
    return (
        <p class="loan-credit">
            <span text={`${maker}. ${made}. Photo: ${photo}, `} />
            <a href={licenceUrl} target="_blank" text={licence} />
            <span text=", via " />
            <a href={sourceUrl} target="_blank" text={source} />
            <span text={`. ${change}.`} />
        </p>
    );
}
