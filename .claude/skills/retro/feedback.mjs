// Finds what the user has typed about each game in packages/games/ that keeps
// a playbook, in the transcripts Claude Code saves of its sessions. The /retro
// skill reads the messages through `read-feedback.mjs`, and the reminder hook
// (`.claude/hooks/remind-about-retros.mjs`) counts them. The /draw-review skill
// reads the same transcripts, for what agents did rather than what the user said.
//
// Archiving a session in VS Code only hides it from the list. Its transcript
// stays on disk, so archived sessions are read like any other.
import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, statSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join, resolve } from 'node:path';

const CLAUDE_DIR = process.env.CLAUDE_CONFIG_DIR ?? join(homedir(), '.claude');
const TRANSCRIPTS_DIR = join(CLAUDE_DIR, 'projects');
/**
 * Where each game's last retro is recorded, and the last draw review. It's
 * beside the transcripts, not in a repo, because each computer has transcripts
 * of its own.
 */
const RECORDS_FILE = join(CLAUDE_DIR, 'retros.json');
/** How many times a session must name the game's folder to count as being about the game. */
const LEAST_MENTIONS = 20;
/** Messages that Claude Code writes in the user's name, such as a slash command's output. */
const NOT_TYPED = /^\s*(<command-|<local-command|<task-notification|<agent-message|\[Request interrupted)/;

/** Returns the main checkout's folder, also from inside one of its worktrees, which don't hold the games. */
export function findMainCheckout() {
    const checkout = resolve(import.meta.dirname, '../../..');
    return checkout.replace(/[\\/]\.claude[\\/]worktrees[\\/].*$/, '');
}

/** Returns the IDs of the games that keep a playbook. */
export function findGamesWithPlaybooks() {
    const gamesDir = join(findMainCheckout(), 'packages/games');
    return readdirSync(gamesDir).filter((id) => existsSync(join(gamesDir, id, 'playbook/README.md')));
}

/** Returns a game's record: `coveredUntil`, the time its last retro read up to, and when the hook last looked and reminded. */
export function readRecord(gameId) {
    return readRecords()[gameId] ?? {};
}

/** Changes some of a game's record, and keeps the rest. */
export function updateRecord(gameId, changes) {
    const records = readRecords();
    records[gameId] = { ...records[gameId], ...changes };
    mkdirSync(dirname(RECORDS_FILE), { recursive: true });
    // Written to one side and renamed, so another session never reads half a file
    const partFile = `${RECORDS_FILE}.${process.pid}`;
    writeFileSync(partFile, `${JSON.stringify(records, undefined, 4)}\n`);
    renameSync(partFile, RECORDS_FILE);
}

/** Counts the messages typed since `sinceMs` in sessions about the game. Quick enough for a hook, since it parses few lines. */
export function countMessages(gameId, sinceMs) {
    const seen = new Set();
    for (const file of findTranscripts(sinceMs)) {
        const bytes = readFileSync(file);
        if (!isAboutGame(bytes, gameId)) continue;
        for (let at = bytes.indexOf('"kind":"human"'); at !== -1; at = bytes.indexOf('"kind":"human"', at + 1)) {
            const start = bytes.lastIndexOf('\n', at) + 1;
            const end = bytes.indexOf('\n', at);
            const message = readMessage(parseLine(bytes.toString('utf8', start, end === -1 ? bytes.length : end)));
            if (message !== undefined && message.timeMs > sinceMs) seen.add(message.id);
        }
    }
    return seen.size;
}

/**
 * Returns what the user typed since `sinceMs` in sessions about the game, oldest
 * first, each with the end of what Claude had said before it.
 */
export function readMessages(gameId, sinceMs) {
    const messages = new Map();
    for (const file of findTranscripts(sinceMs)) {
        const bytes = readFileSync(file);
        if (!isAboutGame(bytes, gameId)) continue;
        let saidBefore = '';
        for (const line of splitLines(bytes)) {
            const entry = parseLine(line);
            if (entry === undefined || entry.isSidechain) continue;
            if (entry.type === 'assistant') {
                saidBefore = readText(entry.message?.content) || saidBefore;
                continue;
            }
            const message = readMessage(entry);
            // A session that was resumed or compacted repeats messages, under the same ID
            if (message === undefined || message.timeMs <= sinceMs || messages.has(message.id)) continue;
            messages.set(message.id, { ...message, saidBefore, session: file.match(/([^\\/]{8})[^\\/]*\.jsonl$/)[1] });
        }
    }
    return [...messages.values()].sort((a, b) => a.timeMs - b.timeMs);
}

/**
 * Returns the transcripts written to since `sinceMs`, of sessions in the main
 * checkout, its worktrees and its games' folders. Claude Code names a project's
 * folder for its path, with each character but letters and digits as a hyphen.
 * A session's subagents have transcripts of their own, in a folder named for
 * the session, which are left out unless they're asked for.
 */
export function findTranscripts(sinceMs, { withSubagents = false } = {}) {
    if (!existsSync(TRANSCRIPTS_DIR)) return [];
    const checkoutName = findMainCheckout().replace(/[^a-z0-9]/gi, '-').toLowerCase();
    const isOurs = (name) => name === checkoutName || name.startsWith(`${checkoutName}--claude-worktrees-`) || name.startsWith(`${checkoutName}-packages-games-`);
    const isWanted = (file) => file.endsWith('.jsonl') && (withSubagents || !/[\\/]/.test(file));
    return readdirSync(TRANSCRIPTS_DIR)
        .filter((name) => isOurs(name.toLowerCase()))
        .flatMap((name) => readdirSync(join(TRANSCRIPTS_DIR, name), { recursive: withSubagents }).filter(isWanted).map((file) => join(TRANSCRIPTS_DIR, name, file)))
        .filter((file) => statSync(file).mtimeMs > sinceMs);
}

/** Yields a transcript's lines one at a time, since the longest are too long to hold as one string. */
export function* splitLines(bytes) {
    for (let start = 0; start < bytes.length;) {
        const newline = bytes.indexOf(10, start);
        const end = newline === -1 ? bytes.length : newline;
        yield bytes.toString('utf8', start, end);
        start = end + 1;
    }
}

/** Returns a transcript's line as an entry, or undefined if it isn't whole. */
export function parseLine(line) {
    try {
        return JSON.parse(line);
    }
    catch {
        // The last line may be half written, by a session that's running
        return undefined;
    }
}

/** Returns what the user typed or chose in a transcript's entry, or undefined if the entry holds neither. */
export function readMessage(entry) {
    if (entry === undefined || entry.isMeta || entry.isSidechain || entry.isCompactSummary) return undefined;
    const text = readTyped(entry);
    if (text === undefined || text === '' || NOT_TYPED.test(text)) return undefined;
    return { id: entry.attachment?.source_uuid ?? entry.uuid, timeMs: Date.parse(entry.attachment?.timestamp ?? entry.timestamp), text };
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

function readRecords() {
    try {
        return JSON.parse(readFileSync(RECORDS_FILE, 'utf8'));
    }
    catch {
        return {};
    }
}

function isAboutGame(bytes, gameId) {
    let mentions = 0;
    for (let at = bytes.indexOf(gameId); at !== -1; at = bytes.indexOf(gameId, at + 1)) {
        // The path may be written with either slash, and a backslash is escaped once or more in JSON
        if (/games[\\/]+$/.test(bytes.toString('latin1', Math.max(0, at - 12), at))) mentions++;
        if (mentions >= LEAST_MENTIONS) return true;
    }
    return false;
}

function readTyped(entry) {
    // Typed while Claude was working
    if (entry.attachment?.type === 'queued_command') {
        return entry.attachment.origin?.kind === 'human' ? readText(entry.attachment.prompt) : undefined;
    }
    if (entry.type !== 'user') return undefined;
    if (entry.origin?.kind === 'human') return readText(entry.message?.content);
    // Answers to Claude's questions
    const answers = entry.toolUseResult?.answers;
    if (answers !== undefined) return Object.entries(answers).map(([question, answer]) => `[Asked: ${question}]\n${answer}`).join('\n');
    // A tool call turned down, with a reason
    const refusal = readText(entry.message?.content).match(/^The user doesn't want to proceed[\s\S]*?the user said:\s*([\s\S]+)/);
    return refusal === null ? undefined : `[Turned down a tool call]\n${refusal[1]}`;
}

/** Returns a message's text, without what the editor and Claude Code add to it. */
function readText(content) {
    if (typeof content === 'string') return clean(content);
    if (!Array.isArray(content)) return '';
    return clean(content.map((part) => {
        if (part.type === 'text') return part.text;
        if (part.type === 'image') return '[image]';
        return part.type === 'tool_result' && typeof part.content === 'string' ? part.content : '';
    }).join('\n'));
}

function clean(text) {
    return text
        .replace(/<system-reminder>[\s\S]*?<\/system-reminder>/g, '')
        .replace(/<ide_opened_file>[\s\S]*?<\/ide_opened_file>/g, '')
        .replace(/<ide_selection>([\s\S]*?)<\/ide_selection>/g, (_, selection) => `[${selection.trim().slice(0, 300)}]\n`)
        .trim();
}
