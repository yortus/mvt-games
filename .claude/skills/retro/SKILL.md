---
name: retro
description: Looks back over what the user has said about a game since its last retro, compares it with the game's playbook, and proposes changes to the playbook, automatic checks and cards for the user to approve. Use when the user types /retro, or asks to look back over recent sessions, capture lessons from feedback, or bring a game's playbook up to date.
argument-hint: "[game-id]"
---

# Retro

A game in `packages/games/<id>/` can keep a playbook, in `playbook/`, of what
its playtests have taught. A retro reads what the user has typed since the last
one, and proposes how the playbook should change. The user decides.

Run everything from the root of the main checkout.

## 1. Collect the feedback

```
node .claude/skills/retro/read-feedback.mjs
node .claude/skills/retro/read-feedback.mjs <game-id> <scratchpad>/feedback.md
```

The first command lists the games and how much is waiting. Use the game the user
named, or the only one. If there are several, ask.

The second writes every message the user typed about the game since its last
retro, in every session on this computer, archived ones included. Before each is
the end of what Claude had just said. Note the time in the line "Covers
everything typed up to", which you need in step 5.

Read the whole file yourself, in parts if it's long. A summary loses the exact
words, and the words are what you're here for. Then read all of the game's
playbook, and the titles of its cards.

A session counts as being about the game if it names the game's folder often
enough, so some messages will be about something else. Skip them.

## 2. Pick out the lessons

For each piece of feedback, ask whether it will apply to the next thing of its
kind. "Move this door left" won't. "Doors keep leading nowhere" will. Look hardest
for these:

- **The same thing said again**, in this retro or since the playbook was written.
  If the playbook covers it already, the rule isn't working. It may be unclear,
  in the wrong page, or in need of a check.
- **A correction** of something Claude did unasked, or misread.
- **Something the user liked.** What worked is worth keeping too.
- **A lesson the user has since gone back on.** Take that rule out, or change it.

Follow the user's latest word where two messages disagree. Much of what's said in
a playtest is an idea being tried out, so don't turn one into a rule until it has
lasted.

## 3. Send each one to the strongest place that fits

1. **A check**, if a program could catch it, such as a test, a lint rule or an
   editor's problems list. It works without anyone having to remember it.
2. **The playbook**, if it needs judgement.
3. **A card** on the game's notes board, if it's about one thing in the game.
4. **The public repo's docs, or your memory**, if it's about how the user works
   everywhere, rather than on this game. Never write a private game's name, or
   anything from its repo, in the public repo.
5. **Nowhere.** Most messages belong here. Say so.

## 4. Propose, and wait

Show the user a short numbered list, the most valuable first, and at most about
ten. For each, say:

- the change, in the words you'd write, and which page or file it goes in
- the evidence, as a short quote or two with their dates
- whether it's a new rule, a change to one, or one to take out

Then say in a sentence what you left out, and ask which to make. If nothing is
worth changing, say that. An empty retro is a good one.

Don't edit anything before the user answers.

## 5. Make the approved changes

- Merge with a rule that's there before you add another. Keep each playbook page
  short enough to read before starting work, at about 100 lines.
- Build a check only if it's small. Otherwise write a card for it.
- Leave everything unstaged, and suggest a commit message for each repo changed.
- Record what the retro covered, with the time from step 1:

```
node .claude/skills/retro/read-feedback.mjs <game-id> --covered <time>
```

Record it even if the user approved none of the changes, since they've been
considered. Don't record it if the user stopped partway.
