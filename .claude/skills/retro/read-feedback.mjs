// The /retro skill's command line, over `feedback.mjs`:
//
//   node .claude/skills/retro/read-feedback.mjs
//       Lists the games that keep a playbook, and how much there is to read.
//   node .claude/skills/retro/read-feedback.mjs <game-id> <output file> [<since>]
//       Writes what the user typed since the game's last retro, or since a date.
//   node .claude/skills/retro/read-feedback.mjs <game-id> --covered <time>
//       Records that a retro has covered everything typed up to a time.
import { writeFileSync } from 'node:fs';
import { countMessages, findGamesWithPlaybooks, readMessages, readRecord, updateRecord } from './feedback.mjs';

/** How much of what Claude said before a message to show, in characters. */
const MOST_SAID_BEFORE = 400;

const [gameId, outputFile, time] = process.argv.slice(2);
const games = findGamesWithPlaybooks();

if (gameId === undefined) {
    for (const id of games) {
        const { coveredUntil } = readRecord(id);
        console.log(`${id}: ${countMessages(id, toMs(coveredUntil))} messages since ${coveredUntil ?? 'the first transcript'}`);
    }
    if (games.length === 0) console.log('No game in packages/games/ has a playbook/README.md.');
}
else if (!games.includes(gameId)) {
    fail(`There is no packages/games/${gameId}/playbook/README.md. Games with one: ${games.join(', ') || 'none'}.`);
}
else if (outputFile === '--covered') {
    if (Number.isNaN(Date.parse(time))) fail('Pass the time that the feedback file gives, such as 2026-01-31T09:00:00.000Z.');
    updateRecord(gameId, { coveredUntil: new Date(time).toISOString() });
    console.log(`Recorded: everything typed up to ${time} is covered.`);
}
else if (outputFile === undefined) {
    fail('Pass a file to write the feedback to.');
}
else {
    const since = time ?? readRecord(gameId).coveredUntil;
    if (since !== undefined && Number.isNaN(Date.parse(since))) fail(`${since} isn't a date.`);
    // Taken before reading, so a message typed meanwhile is left for the next retro
    const readAt = new Date().toISOString();
    const messages = readMessages(gameId, toMs(since));
    const sessions = new Set(messages.map((message) => message.session));
    const heading = `${messages.length} messages from ${sessions.size} sessions, since ${since ?? 'the first transcript'}.\nCovers everything typed up to ${readAt}`;
    writeFileSync(outputFile, [`${heading}\n`, ...messages.map(format)].join('\n'));
    console.log(heading);
}

function format({ session, timeMs, saidBefore, text }) {
    const before = saidBefore.replace(/\s+/g, ' ').slice(-MOST_SAID_BEFORE);
    return `## ${new Date(timeMs).toISOString().slice(0, 16)}, session ${session}\n\n${before === '' ? '' : `> Claude, just before: ...${before}\n\n`}${text}\n`;
}

function toMs(time) {
    return time === undefined ? 0 : Date.parse(time);
}

function fail(message) {
    console.error(message);
    process.exit(1);
}
