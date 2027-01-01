# v-snap: A Test File That Never Starts Loses Its References

| Field    | Value      |
| -------- | ---------- |
| Priority | high       |
| Created  | 2026-12-30 |
| Updated  | 2026-12-31 |

## Description

A run deleted all 27 reference images of a visual test file, though no test
had been renamed or removed. Its test page had never started, so none of its
tests ran. v-snap 0.9.0 seems to have taken every reference for one that no
test uses.

Git can bring the images back, since v-snap deletes only what git tracks. But
the deletion is easy to miss, and it looks like somebody's own change when you
come to commit.

### What happened

On 2026-12-30, on Windows, two `npx vitest run <visual test file>` commands
were started at the same moment. Both were outside CI, and without `-u`.

1. The two runs clashed over Vite's dependency cache. One reported `EPERM:
   operation not permitted, rename '...\deps_temp_7476832a' -> '...\deps'`.
2. In one run, the page never started: `The iframe "__vitest_all__" did not
   become ready within 60000ms`. Vitest called it an unhandled error, and
   counted `no tests` and `1 error`.
3. Afterwards, the test file's 27 references were gone from the working copy.

### The likely cause

This comes from reading the code. Nobody has reproduced it yet.

`runChecks`, in
[reporter.ts](../../packages/libraries/v-snap/src/node/reporter.ts), already
leaves out a file that failed to load, "because it has no tests to say which
references it uses". It finds those files with `m.errors().length === 0`. A page
that never starts seems to be an error of the run, not of the file, so the file
counts as loaded, with no tests. `settleOrphans` then finds references
that no test used or named, and deletes them.

The run's own errors do reach the reporter: they're the second argument of
`onTestRunEnd`. It's called `_errors`, and isn't used.

### The fix

- Count a file as loaded only if its tests were collected and the file ran to
  its end.
- Delete nothing in a run with unhandled errors. A page can also crash halfway,
  after some of its tests, and then the rest look unused too.
- Say in the summary that the references were kept, and why, as it does for a
  file that failed to load.

A file whose last visual test was deleted on purpose also has no tests. Decide
whether its references should still go. If the two cases can't be told apart,
keep the images and list them.

Until it's fixed, start visual runs one after another. To split them into
`--shard` parts that run at once, set `CI=1`, which writes and deletes nothing.

## Acceptance Criteria

- [x] A test reproduces it: a file that the run includes, whose page never
      starts, keeps its references
- [x] So does a file with an import error or a syntax error, one whose page
      crashes halfway, and one that a timeout stops
- [x] A renamed test's old reference is still deleted, as the docs say
- [x] The summary says which references were kept, and why
- [x] [Running the tests](../../packages/libraries/v-snap/docs/running-tests.md)
      describes the new rule
- [x] There's a changeset, and `npm run test:vsnap` passes

## Progress Log

- 2026-12-30: Created. The images were restored from git.
- 2026-12-31: Reproduced and fixed, on Windows only so far. The likely cause
  above was right: a file that the page never reached has no errors of its
  own, but its state is `pending`. Any lost page did the same damage, not
  only one that never started. A page that crashed or reloaded during one
  file cost the files after it their references. Now `runChecks` looks at
  each file's state, and a run with unhandled errors deletes nothing.
- 2026-12-31: A file whose last test was deleted needed no decision. Vitest
  fails such a file ("No test suite found"), so v-snap counts it as one that
  failed to load, and keeps its references. Deleting the file removes them.
- 2026-12-31: Merged into `vnext`. CI passed, with the new tests on macOS,
  Windows and Ubuntu. Finished.
