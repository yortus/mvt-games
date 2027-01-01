---
name: draw-review
description: Looks back over how agents used `npx v-snap draw` since the last review, from the transcripts of past sessions, and proposes fixes to the command, its docs and its instructions for the user to approve. Use when the user types /draw-review, or asks how v-snap draw is working out, whether agents use it, or what to improve in it.
---

# Draw Review

`npx v-snap draw` was built for agents, so how agents use it shows what to fix.
Claude Code saves a transcript of every session and subagent on this computer.
A review reads those since the last one, and proposes changes. The user decides.

Run everything from the root of the main checkout.

## 1. Collect the draws

```
node .claude/skills/draw-review/read-draws.mjs <scratchpad>/draws.md
```

It prints a table of the sessions, and writes the details to the file: each
draw with its time and what it printed, the other ways that agents looked at
pictures, and what was said about the command. Note the time in the line "Covers
everything up to", which you need in step 5. To look further back, pass a
date after the file's name.

Read the whole file. Then read v-snap's
[Looking at Views](../../../packages/libraries/v-snap/docs/looking-at-views.md),
to know what agents were told.

Skip the sessions that worked on v-snap itself, since they ran the command to
test it.

## 2. Look for what got in the way

- **A draw with trouble.** Was it the pose, or the command? If it was the
  pose, did the message say how to fix it?
- **The same file drawn many times.** That's normal while a view changes. Look
  for draws that changed only the options, which suggests that the first sheet
  didn't show enough.
- **A slow draw.** The time is for the whole tool call, so it includes any
  other commands in it, and any wait for permission. Time the draw again
  yourself before you say that it's slow.
- **Another way of looking at pictures.** Many are right: `draw` shows one
  view, so a browser script is the way to check a page, input or frame rates.
  Count the ones that `draw` could have done, and find out why it wasn't used.
- **An option that nobody uses.** Is it unknown, or not needed?
- **Pictures that were drawn and never opened.** The table counts the images
  that the command drew apart from all others, such as reference images.
- **A remark** from the user or an agent. The user's count most. An agent
  that says it went well is weak evidence, so go by what it did.

The file shortens what it quotes. To see what led up to a draw, find its
transcript, in a folder of `~/.claude/projects/`. The session's name in the
table is the start of the transcript's file name.

Check a problem yourself before you propose a fix. Draw the same file, if it's
still there, or a small one like it.

## 3. Send each one to the place that fits

1. **The command**, if it could have done better: a clearer message, a better
   default, or a missing option.
2. **`AGENTS.md` or the view skill**, if agents didn't know what it can do.
3. **v-snap's docs**, if they looked and couldn't find it.
4. **A task**, if it's too big to fix now.
5. **Nowhere.** One odd draw isn't a pattern. Say so.

## 4. Propose, and wait

Tell the user in a sentence or two whether agents use the command, with the
numbers. Then show a short numbered list, the most valuable first. For each,
give the change, where it goes, and the evidence. If nothing is worth changing,
say that.

Don't edit anything before the user answers.

## 5. Make the approved changes

- Leave everything unstaged, and suggest a commit message.
- While stage 4 of
  [proposal 122](../../../notes/proposals/122-v-snap-ad-hoc-pictures-and-films.md)
  is open, add what the review found to the proposal.
- **Keep proprietary games out of it.** Transcripts hold their names, code and
  pictures. This repo is public, so write only the general lesson, about "a
  standalone game", and never copy the draws file into a repo.
- Record what the review covered, with the time from step 1:

```
node .claude/skills/draw-review/read-draws.mjs --covered <time>
```

Record it even if the user approved none of the changes. Don't record it if
the user stopped partway.
