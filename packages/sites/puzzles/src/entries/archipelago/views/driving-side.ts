// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

/** The side of the road cars drive on. */
export type DrivingSide = 'left' | 'right';

// ---------------------------------------------------------------------------
// Factory
// ---------------------------------------------------------------------------

/**
 * Returns the side of the road cars drive on where the player is, from
 * their browser's languages, such as `navigator.languages`. The first
 * language that names a country, such as `en-AU` or `fr-CA`, says which
 * country. A language alone, such as `en`, names no country. If none of
 * them does, the cars drive on the left, as they do in Britain and
 * Australia.
 */
export function findDrivingSide(languages: readonly string[]): DrivingSide {
    for (let i = 0; i < languages.length; i++) {
        const country = findCountry(languages[i]);
        if (country !== undefined) return LEFT_DRIVING_COUNTRIES.has(country) ? 'left' : 'right';
    }
    return 'left';
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** The country `language` names, as its two-letter code, or undefined if it names none, or isn't a language tag. */
function findCountry(language: string): string | undefined {
    try {
        const region = new Intl.Locale(language).region;
        // A region can be a number, such as 419 for Latin America, which is no one country
        return region !== undefined && /^[A-Z]{2}$/.test(region) ? region : undefined;
    }
    catch {
        return undefined;
    }
}

/**
 * The countries and territories where cars drive on the left, by their
 * two-letter codes. Every other country drives on the right.
 */
const LEFT_DRIVING_COUNTRIES: ReadonlySet<string> = new Set([
    'AG', 'AI', 'AU', 'BB', 'BD', 'BM', 'BN', 'BS', 'BT', 'BW', 'CC', 'CK', 'CX', 'CY', 'DM', 'FJ', 'FK', 'GB', 'GD', 'GG',
    'GY', 'HK', 'ID', 'IE', 'IM', 'IN', 'IO', 'JE', 'JM', 'JP', 'KE', 'KI', 'KN', 'KY', 'LC', 'LK', 'LS', 'MO', 'MS', 'MT',
    'MU', 'MV', 'MW', 'MY', 'MZ', 'NA', 'NF', 'NP', 'NR', 'NU', 'NZ', 'PG', 'PK', 'PN', 'SB', 'SC', 'SG', 'SH', 'SR', 'SZ',
    'TC', 'TH', 'TK', 'TL', 'TO', 'TT', 'TV', 'TZ', 'UG', 'VC', 'VG', 'VI', 'WS', 'ZA', 'ZM', 'ZW',
]);
