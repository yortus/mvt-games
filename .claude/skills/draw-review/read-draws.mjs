// The /draw-review skill's command line. It finds how agents used
// `v-snap draw`, in the transcripts that Claude Code saves of its sessions and
// their subagents:
//
//   node .claude/skills/draw-review/read-draws.mjs <output file> [<since>]
//       Writes every draw since the last review, or since a date, with the
//       other ways that agents looked at pictures, and what was said about it.
//   node .claude/skills/draw-review/read-draws.mjs --covered <time>
//       Records that a review has covered everything up to a time.
import { readFileSync, writeFileSync } from 'node:fs';
import { basename } from 'node:path';
import { stripVTControlCharacters } from 'node:util';
import { findTranscripts, parseLine, readMessage, readRecord, splitLines, updateRecord } from '../retro/feedback.mjs';

/** When the finished command reached the main branch of work. Earlier draws were its own development. */
const FIRST_USE = '2026-12-31T02:55:00.000Z';
/** The last review's key, among the retros' records. */
const RECORD = 'v-snap-draw';
/** How much of a command, of what a draw printed, and of a remark to show, in characters. */
const MOST_COMMAND = 500;
const MOST_OUTPUT = 900;
const MOST_REMARK = 500;

/** A draw that was run, and its arguments: from npx, from a folder of commands, or from v-snap's source. A `|` inside quotes is part of a name for `-t`. */
const DRAW = /(?:^|[\s;&|(])(?:npx(?:\s+--?[\w-]+)*\s+(?:v-snap)|\S*\.bin\/v-snap|node\s+\S*cli\.ts)\s+draw\b((?:"[^"]*"|'[^']*'|[^;&|)\n"'])*)/g;
/** A heredoc's body, which is a file being written, and not a command being run. */
const HEREDOC = /<<-?\s*(['"]?)(\w+)\1([\s\S]*?)\n\s*\2(?=\s|$)/g;
/** What an agent might do instead of drawing, by what its code or command holds. */
const INSTEAD = [
    ['a browser script', /\bchromium\.launch\w*\(/],
    ['a script that works on images', /(?:from|require\(|import\()\s*['"](?:pngjs|sharp|pixelmatch)['"]|\bfrom PIL\b|\bimport PIL\b|(?:^|[\s;&|(])magick\s/],
    ['a visual test that was deleted', /(?:^|[\s;&|(])rm\s[^;&|\n]*visual-tests\/[^;&|\n]*\.test\.tsx?/],
];
/** What v-snap or npx prints if a draw fails, or can't draw a pose. Agents often keep only the end of the output, so any of its lines may be missing. */
const TROUBLE = /couldn't be drawn|^v-snap: |v-snap draw takes|couldn't find (?:a|one) config|could not determine executable|Failed to import test file|^No pictures were drawn/m;
/** A picture with a note that it's blank, and nothing logged before the note. A pose that only logs values draws a blank picture on purpose. */
const BLANK = /^(?!log\b|note\b| )\S.*\nnote +blank/m;
/** A line that a draw prints about its pictures, which shows that it worked. */
const DRAWN = /^(?:sheet|pictures?|unchanged|open) {2}/m;
/** The path of an image, and of one that the command drew. */
const IMAGE = /\.(?:png|jpe?g|webp|gif)$/i;
const DRAWN_IMAGE = /\.vsnap[\\/]+images[\\/]/;
/** Words that a remark about the command holds. */
const ABOUT_DRAW = /v-snap draw|\.vsnap\b|filmstrip|contact sheet/i;

const [first, second] = process.argv.slice(2);
if (first === undefined) fail('Pass a file to write the draws to.');
if (second !== undefined && Number.isNaN(Date.parse(second))) fail(`${second} isn't a date.`);
if (first === '--covered') {
    if (second === undefined) fail('Pass the time that the output file gives, such as 2027-01-31T09:00:00.000Z.');
    updateRecord(RECORD, { coveredUntil: new Date(second).toISOString() });
    console.log(`Recorded: everything up to ${second} is covered.`);
}
else {
    const since = second ?? readRecord(RECORD).coveredUntil ?? FIRST_USE;
    // Taken before reading, so what happens meanwhile is left for the next review
    const readAt = new Date().toISOString();
    const { sessions, seen } = readSessions(Date.parse(since), Date.parse(readAt));
    const lines = [`${seen} transcripts, since ${since}.`, `Covers everything up to ${readAt}`, '', ...describeSummary(sessions)];
    writeFileSync(first, [...lines, '', ...sessions.flatMap(describeSession)].join('\n'));
    console.log(lines.join('\n'));
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** Returns the sessions and subagents in which something of interest happened, the earliest first. */
function readSessions(sinceMs, untilMs) {
    const files = findTranscripts(sinceMs, { withSubagents: true });
    // A session that was resumed or compacted repeats its entries, under the same IDs
    const ids = new Set();
    const sessions = files.map((file) => readSession({ file, sinceMs, untilMs, ids }));
    const isWanted = ({ draws, instead, remarks }) => draws.length + instead.length + remarks.length > 0;
    return { seen: files.length, sessions: sessions.filter(isWanted).sort((a, b) => a.startMs - b.startMs) };
}

function readSession({ file, sinceMs, untilMs, ids }) {
    const session = { name: nameSession(file), startMs: Infinity, cwd: '', draws: [], instead: [], remarks: [], looks: 0, otherLooks: 0 };
    /** The draws whose output hasn't come yet, by their tool call's ID. */
    const waiting = new Map();
    for (const entry of readEntries(file)) {
        const timeMs = Date.parse(entry.timestamp);
        if (!(timeMs > sinceMs && timeMs <= untilMs)) continue;
        const typed = readMessage(entry);
        if (typed !== undefined && ABOUT_DRAW.test(typed.text) && isNew(ids, typed.id)) session.remarks.push({ timeMs, who: 'The user', text: typed.text });
        const content = entry.message?.content;
        if (!Array.isArray(content)) continue;
        for (const [i, part] of content.entries()) {
            if (part.type === 'tool_result') {
                const draw = waiting.get(part.tool_use_id);
                if (draw !== undefined) Object.assign(draw, { seconds: (timeMs - draw.timeMs) / 1000, isError: part.is_error === true, output: stripVTControlCharacters(readOutput(part.content)) });
            }
            if (part.type === 'text' && entry.type === 'assistant' && ABOUT_DRAW.test(part.text) && isNew(ids, `${entry.uuid}:${i}`)) {
                session.remarks.push({ timeMs, who: 'Claude', text: part.text });
            }
            if (part.type !== 'tool_use' || !isNew(ids, part.id)) continue;
            if (part.name === 'Read' && IMAGE.test(part.input.file_path ?? '')) session[DRAWN_IMAGE.test(part.input.file_path) ? 'looks' : 'otherLooks']++;
            const command = part.input.command ?? '';
            for (const [what, pattern] of INSTEAD) {
                const code = `${command}\n${part.input.content ?? ''}\n${part.input.new_string ?? ''}`;
                if (pattern.test(code)) session.instead.push({ timeMs, what, about: part.input.description ?? part.input.file_path ?? '', line: code.split('\n').find((line) => pattern.test(line)) ?? '' });
            }
            const runs = [...command.replace(HEREDOC, '').matchAll(DRAW)].map((match) => match[1].replace(/\s*\d?>.*$/, '').trim());
            if (runs.length === 0) continue;
            const draw = { timeMs, command, runs, cwd: entry.cwd };
            waiting.set(part.id, draw);
            session.draws.push(draw);
        }
        session.startMs = Math.min(session.startMs, timeMs);
        session.cwd ||= entry.cwd ?? '';
    }
    return session;
}

/** Returns a table of the sessions, then how often each option was used. */
function describeSummary(sessions) {
    const draws = sessions.flatMap((session) => session.draws);
    const runs = draws.flatMap((draw) => draw.runs);
    const rows = sessions.map((s) => `| ${s.name} | ${s.draws.length} | ${s.draws.filter(hasTrouble).length} | ${findSlowest(s.draws)} | ${s.looks} | ${s.otherLooks} | ${s.instead.length} | ${s.remarks.length} |`);
    const used = ['-t', '--crop', '--zoom', '--beside', '--keep'].map((option) => `${option} ${runs.filter((run) => run.split(/[\s=]/).includes(option)).length}`);
    return [
        '| Session | Draws | With trouble | Slowest | Drawn images opened | Other images opened | Other ways | Remarks |',
        '| --- | --- | --- | --- | --- | --- | --- | --- |',
        ...rows,
        '',
        `Options, over ${runs.length} runs of the command: ${used.join(', ')}. Draws that printed a filmstrip: ${draws.filter((draw) => /\d+ frames/.test(draw.output ?? '')).length}.`,
    ];
}

function describeSession({ name, cwd, draws, instead, remarks }) {
    const parts = [
        ...draws.map((draw) => ({ timeMs: draw.timeMs, lines: describeDraw(draw) })),
        ...instead.map(({ timeMs, what, about, line }) => ({ timeMs, lines: [`**Another way: ${what}.** ${about}`, '', quote(line.trim(), 200)] })),
        ...remarks.map(({ timeMs, who, text }) => ({ timeMs, lines: [`**${who} said:**`, '', quote(findRemark(text), MOST_REMARK)] })),
    ].sort((a, b) => a.timeMs - b.timeMs);
    return [`## ${name}, in ${cwd}`, '', ...parts.flatMap(({ timeMs, lines }) => [`### ${new Date(timeMs).toISOString().slice(0, 16)}`, '', ...lines, ''])];
}

function describeDraw(draw) {
    const { runs, command, seconds, output } = draw;
    // Other commands in the same call count towards its time, so the reader needs to see them. The files it wrote are left out
    const shown = command.replace(HEREDOC, '<<...').trim();
    const isAlone = shown.length < 60 + runs.join('').length;
    const time = seconds === undefined ? 'no result' : `${seconds.toFixed(0)} s${isAlone ? '' : ', with the rest of its command'}`;
    return [
        `**Draw${hasTrouble(draw) ? ', with trouble' : ''}** (${time})`,
        '',
        ...runs.map((run) => `- \`draw ${run}\``),
        ...isAlone ? [] : ['', quote(shown.slice(-MOST_COMMAND), MOST_COMMAND)],
        '',
        quote(findOwnOutput(output ?? ''), MOST_OUTPUT),
    ];
}

/** Returns whether a draw printed trouble, or its command failed without a sign that the draw worked. Another command in the same call may be what failed. */
function hasTrouble({ isError, output = '' }) {
    return TROUBLE.test(output) || BLANK.test(output) || (isError === true && !DRAWN.test(output));
}

function findSlowest(draws) {
    const seconds = draws.map((draw) => draw.seconds ?? 0);
    return seconds.length === 0 ? '' : `${Math.max(...seconds).toFixed(0)} s`;
}

/** Returns what a command printed from the draw's first line on, or all of it if the draw's part can't be found. */
function findOwnOutput(output) {
    const start = output.search(/^(?:sheet {2}|picture {2}|v-snap|npm error|.*couldn't be drawn)/m);
    return start === -1 ? output : output.slice(start);
}

/** Returns the paragraphs of a text that are about the command. */
function findRemark(text) {
    return text.split(/\n\s*\n/).filter((paragraph) => ABOUT_DRAW.test(paragraph)).join('\n\n');
}

function* readEntries(file) {
    // A line is parsed from the file's bytes, since the longest files are too long for one string
    for (const line of splitLines(readFileSync(file))) {
        const entry = parseLine(line);
        if (entry !== undefined) yield entry;
    }
}

function readOutput(content) {
    if (typeof content === 'string') return content;
    return Array.isArray(content) ? content.map((part) => part.text ?? '').join('\n') : '';
}

/** Returns a transcript's short name, such as `c90a04a8`, or `e0e5c348, subagent a3b6035a`. */
function nameSession(file) {
    const name = basename(file, '.jsonl');
    const parent = file.match(/([^\\/]{8})[^\\/]*[\\/]subagents[\\/]/);
    return parent === null ? name.slice(0, 8) : `${parent[1]}, subagent ${name.replace(/^agent-/, '').slice(0, 8)}`;
}

function isNew(ids, id) {
    if (ids.has(id)) return false;
    ids.add(id);
    return true;
}

function quote(text, most) {
    const short = text.length > most ? `${text.slice(0, most)}...` : text;
    return short.split('\n').map((line) => `> ${line}`.trimEnd()).join('\n');
}

function fail(message) {
    console.error(message);
    process.exit(1);
}
