/**
 * Serves one standalone game alone, on its own Vite dev server, as
 * `npm run dev -w <site>` serves one site. `npm run dev` serves every game
 * too, beside the sites, so this is for when you want the game by itself.
 *
 * Usage:  npm run dev:game -- <id>               (from the repo's root)
 *         npm run dev:game -- <id> --https       over HTTPS, so a phone on the network gets sound
 *         npm run dev:game -- <id> --port 5174   on another port
 *
 * The game is at `/<id>/`, and its editor pages, if it has any, at
 * `/<id>/src/tools/<tool>/`.
 */

import { join } from 'node:path';
import process from 'node:process';
import { createServer } from 'vite';
import { findGameDir } from './find-game-dirs.ts';

const args = process.argv.slice(2);
const isHttps = args.includes('--https');
const portIndex = args.indexOf('--port');
const port = portIndex >= 0 ? Number(args[portIndex + 1]) : undefined;

let dir: string;
try {
    dir = findGameDir(args[0]?.startsWith('--') ? undefined : args[0]);
}
catch (error) {
    console.error(error instanceof Error ? error.message : error);
    console.error('Usage: npm run dev:game -- <id> [--https] [--port <port>]');
    process.exit(1);
}

const server = await createServer({
    configFile: join(dir, 'vite.config.ts'),
    // The base config adds HTTPS in this mode, as `vite --mode https` does for a site
    mode: isHttps ? 'https' : 'development',
    server: { port, host: isHttps ? true : undefined },
});
await server.listen();
server.printUrls();
server.bindCLIShortcuts({ print: true });
