// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

/** The museum's name, as it's set on the wall behind the desk. */
export const MUSEUM_NAME_LINES = ['The Museum of', 'Living Pictures'] as const;

/**
 * What the museum is called. It's on the menu, in the browser's tab and in a
 * shared link's preview, and all of them read it from here.
 */
export const MUSEUM_NAME = MUSEUM_NAME_LINES.join(' ');
