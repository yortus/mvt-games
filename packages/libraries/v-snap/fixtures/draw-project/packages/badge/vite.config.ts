// The package's own config. It's nearer to the package's files than the
// repository's, but it doesn't call vsnap(), so the draw command passes over
// it. The views need its define.
import { defineConfig } from 'vite';

export default defineConfig({
    define: { __BADGE_COLOUR__: JSON.stringify('#ff4f8b') },
});
