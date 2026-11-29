# Coding style: this repo's additions

The shared `coding-style` skill holds the general conventions. This file holds what differs or is added in this repository, and wins where the two conflict.

## Commit messages

- Start the header with `feat`, `fix` or `chore` only; the other types the skill lists are not used here.
- Put the feature or area in parentheses when a commit targets one: `feat(table):`, `fix(json-form):`, `chore(docs):`.
- Reference the issue in the message when a commit targets one.

## Tests

`CONTRIBUTING.md` is the source of truth for the test runners and how to run them. Browser tests use the `*.test-browser.js` suffix next to the source file they cover; Node tests use `*.test.js`.
