// A Claude Code hook, run as the user sends each message (see
// .claude/settings.json). Once enough has been typed about a game since its last
// /retro, it asks Claude to end its reply with a one-line reminder.
//
// It runs on a message rather than as a session ends, because archiving a
// session in VS Code doesn't run a hook. It reaches the user through Claude's reply,
// because the VS Code panel doesn't show a message that a hook prints itself.
import { readFileSync } from 'node:fs';
import { countMessages, findGamesWithPlaybooks, readRecord, updateRecord } from '../skills/retro/feedback.mjs';

/** How many messages about a game make a retro worth running. A busy week brings about 90. */
const ENOUGH_MESSAGES = 50;
const HOUR_MS = 60 * 60 * 1000;
/** The shortest time between two counts, since a count reads every recent transcript. */
const COUNT_EVERY_MS = HOUR_MS;
/** The shortest time between two reminders. A little under a day, so they don't drift later each day. */
const REMIND_EVERY_MS = 20 * HOUR_MS;

try {
    const { prompt = '' } = JSON.parse(readFileSync(0, 'utf8'));
    // A message that starts with a tag is from Claude Code, such as a finished background task's
    if (!/^\s*(\/retro\b|<(task-notification|agent-message)\b)/.test(prompt)) remind();
}
catch (error) {
    // A reminder must never get in the way of the user's message
    console.error(error);
}

function remind() {
    const due = findGamesWithPlaybooks().map(countIfDue).filter((game) => game.count >= ENOUGH_MESSAGES);
    if (due.length === 0) return;
    for (const { id } of due) updateRecord(id, { remindedAt: new Date().toISOString() });
    const games = due.map(({ id, count }) => `\`/retro ${id}\` (${count} messages since its last retro)`).join(' and ');
    const additionalContext = `Retro reminder, from this project's hook: end your reply to this message with one short line telling the user that it's worth running ${games}. `
        + 'Do the rest of the reply as usual. Don\'t run the retro yourself unless the user asks, and don\'t repeat the reminder in later replies.';
    process.stdout.write(JSON.stringify({ hookSpecificOutput: { hookEventName: 'UserPromptSubmit', additionalContext } }));
}

function countIfDue(id) {
    const { coveredUntil, countedAt, remindedAt } = readRecord(id);
    if (msSince(remindedAt) < REMIND_EVERY_MS || msSince(countedAt) < COUNT_EVERY_MS) return { id, count: 0 };
    updateRecord(id, { countedAt: new Date().toISOString() });
    return { id, count: countMessages(id, coveredUntil === undefined ? 0 : Date.parse(coveredUntil)) };
}

function msSince(time) {
    return time === undefined ? Infinity : Date.now() - Date.parse(time);
}
