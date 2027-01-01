/**
 * Loads the soft shade in the building's corners, which the museum's build
 * worked out (`scripts/building-shades-plugin.ts`). Returns undefined where
 * there's none, as on the dev server, or if it doesn't load. The building's
 * view then works it out, which takes longer and looks the same.
 */
export async function loadBuildingShades(): Promise<Uint8Array | undefined> {
    const link = document.querySelector<HTMLLinkElement>('link#building-shades');
    if (link === null || typeof DecompressionStream === 'undefined') return undefined;
    try {
        const response = await fetch(link.href);
        if (!response.ok || response.body === null) return undefined;
        const shades = response.body.pipeThrough(new DecompressionStream('gzip'));
        return new Uint8Array(await new Response(shades).arrayBuffer());
    }
    catch {
        return undefined;
    }
}
