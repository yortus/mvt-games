import { inject } from 'vitest';

// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

/** A project's `vsnap.config.ts`, which runs in the test page. */
export interface VsnapConfig {
    /**
     * The project's settings for each renderer's views, such as
     * `pixiViews({ pixelArt: true })`. A renderer that isn't listed uses its
     * defaults.
     */
    readonly views: readonly ViewSettings[];
}

/** A project's settings for one renderer's views, which `pixiViews()` and `threeViews()` return. */
export interface ViewSettings {
    /** The renderer, which its test function finds the settings by. */
    readonly renderer: 'pixi' | 'three';
}

// ---------------------------------------------------------------------------
// Functions
// ---------------------------------------------------------------------------

/** Returns a project's `vsnap.config.ts` settings as they are. It's there for its types, which check the config as you write it. */
export function defineVsnapConfig(config: VsnapConfig): VsnapConfig {
    return config;
}

/**
 * Loads the project's `vsnap.config.ts`, once for each page, and returns its
 * settings. If the project doesn't have one, there are no settings. It throws
 * if the file lists a renderer twice, or lists something other than
 * `pixiViews()` and `threeViews()`.
 */
export function loadVsnapConfig(): Promise<VsnapConfig> {
    config ??= load();
    return config;
}

/** Returns the project's settings for one renderer's views, or undefined if its `vsnap.config.ts` doesn't list any. */
export async function findViewSettings<S extends ViewSettings>(renderer: S['renderer']): Promise<S | undefined> {
    return (await loadVsnapConfig()).views.find((settings): settings is S => settings.renderer === renderer);
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

let config: Promise<VsnapConfig> | undefined;

/** The function that returns each renderer's settings, for messages. */
const SETTINGS_FUNCTIONS: Readonly<Record<string, string>> = { pixi: 'pixiViews()', three: 'threeViews()' };

async function load(): Promise<VsnapConfig> {
    // Vite resolves this name to the project's file, as it resolves the
    // project's own imports of it, so a test that imports the file gets this
    // same module.
    // @ts-expect-error -- an alias that v-snap's config sets for each project, which TypeScript can't see
    const loaded = ((await import('virtual:vsnap-config')) as { readonly default: VsnapConfig }).default;
    const file = inject('vsnapConfigFile');
    const listed = new Set<string>();
    for (const { renderer } of loaded.views) {
        const name = SETTINGS_FUNCTIONS[renderer];
        if (name === undefined) {
            throw new Error(`${file} lists views that are neither pixiViews() nor threeViews(). To test another renderer's views, create a test function for them with createCanvasTest, and import it in your tests.`);
        }
        if (listed.has(renderer)) throw new Error(`${file} lists ${name} more than once. List it once.`);
        listed.add(renderer);
    }
    return loaded;
}
