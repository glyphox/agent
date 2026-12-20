# GLYPHOX.md

This repository, `glyphox/agent`, is Chronosieve's fork of [opencode](https://github.com/anomalyco/opencode) (`anomalyco/opencode`). Chronosieve uses it to build the agent that runs inside Glyphox's Assistant. It is kept in step with upstream every week. It is not affiliated with or endorsed by opencode's authors.

The code is opencode's, under opencode's MIT licence in `LICENSE`. `LICENSE` keeps opencode's copyright line and adds Chronosieve's beneath it, as Kilo's fork of opencode does. Every upstream notice in the source is kept. Glyphox's own changes in this fork are under the same MIT licence, so that each one can be offered to upstream as it is.

The repository is public, because GitHub makes every fork of a public repository public. Nothing private is ever committed here.

Three files are Glyphox's versions as a whole: this file, `README.md` (the fork's own, "Glyphox Agent", which credits opencode and links here) and `LICENSE`. The fork's automation lives in `glyphox/platform`:

- `.github/workflows/agent-sync.yml` runs every Monday and on demand. It pushes upstream's new tags here as they are. It opens a pull request that merges upstream's `dev` into this fork's `dev`, and reports the marker check and the agent contract test on it as the status `glyphox/contract`.
- `.github/workflows/agent-release.yml` builds a release from a tag such as `v2.6.3-glyphox.1`. It uploads the builds to `downloads.glyphox.com/agent/<release>/`, creates a GitHub Release here, and opens the pull request in `glyphox/platform` that moves the IDE's pin.

The plan behind both is `docs/plans/assistant-on-opencode.md`, §13, in `glyphox/platform`.

## How the sync works

The sync branch, `sync/upstream-<date>`, is a merge of this fork's `dev` and upstream's `dev`. `README.md` and `GLYPHOX.md` are always kept as this fork's whenever the fork has changed them, whatever upstream did to them. This is the keep-ours rule that Kilo's sync applies to its own README. If any other file conflicts, the branch is upstream's `dev` as it is, and the pull request names the files for a person to resolve by their entries below.

The pull request is merged with a merge commit, never a squash or a rebase. A squash or a rebase would rewrite upstream's commits, and the next sync would then conflict with itself.

## How releases are made

A release is the tag `v<upstream version>-glyphox.<n>` on the branch `glyphox/release-<upstream version>`. That branch starts at upstream's tag `v<upstream version>`. It adds Glyphox's three whole files from `dev`, and then each change listed below, cherry-picked in its order. `<n>` counts Glyphox's builds of the same upstream version. Releases are never cut from `dev`, because `dev` moves every week.

A build reports upstream's version, so `opencode --version` says `2.6.3` for `v2.6.3-glyphox.1`. Glyphox's build number lives in the tag, the storage path and the IDE's pin. Commands, packages and executables keep opencode's names, because the IDE runs the agent and no person types them.

## Markers

Every change Glyphox makes to one of opencode's files is marked in the code, as Kilo marks its changes with `kilocode_change`:

- A line Glyphox adds or changes carries `glyphox_change` in a comment on the same line, for example `// glyphox_change`, `# glyphox_change` or `{/* glyphox_change */}`.
- A block of such lines sits between a `// glyphox_change start` line and a `// glyphox_change end` line.
- A source file Glyphox adds outside a Glyphox path starts with `// glyphox_change - new file`, after a shebang if it has one.
- Code that is Glyphox's own goes in a path that contains `glyphox` in a folder or file name, such as `packages/cli/src/glyphox/`. Such a path needs no marker.
- A file that cannot carry a comment, such as a JSON file, and a deleted file are named on the entry's `- Files:` line below. So is every file a marked change touches, so that the sync's pull request can name the files that may conflict.
- Blank lines need no marker. This file, `README.md` and `LICENSE` need neither a marker nor an entry.

`scripts/agent/glyphox-markers.mjs` in `glyphox/platform` checks the convention. The sync runs it on every sync pull request, where a failure fails `glyphox/contract`, and the release runs it before it pushes a release branch, where a failure stops the release.

## Settings that differ from a plain fork

These change how the repository behaves without changing a file.

- **Actions are switched off** (Settings, Actions, General, "Disable actions"). None of upstream's workflows runs here, including any workflow upstream adds later. Their files are not edited.
- **The `dev` branch is protected** by the ruleset `dev`. A pull request needs one approving review and the `glyphox/contract` status before it merges. It does not have to be up to date with `dev`, because updating a sync branch would make a new head without a contract result. Merge commits are allowed and a linear history is not required. Nobody pushes to `dev` directly. The repository's administrators are on the ruleset's bypass list "For pull requests only": in an emergency they can merge a pull request without the approval or the status, but they cannot push to `dev` directly.
- **Two tag rulesets protect `v*` tags.** The ruleset `tags-create` restricts creations, and only the GitHub App "Glyphox Agent Sync" is on its bypass list, so only the App can create a `v*` tag. The ruleset `tags-immutable` restricts updates and deletions and blocks force pushes, and nobody is on its bypass list, so nobody can move or delete a `v*` tag once it exists, the App and the administrators included. An upstream tag here therefore always names the commit it was pushed with, which is the commit it names upstream.
- **The GitHub App "Glyphox Agent Sync"**, owned by the `glyphox` organisation and installed on this repository only, pushes the tags and branches, opens the sync pull requests, reports `glyphox/contract`, and creates the GitHub Releases.
- **The About description** says that this is Chronosieve's fork of opencode for Glyphox, that it is not affiliated with opencode's authors, and that it is under opencode's MIT licence.

## Glyphox's changes

A change goes into this fork only when Glyphox cannot reach the same result from outside opencode: through its configuration, a plugin, an MCP server, or Glyphox's own adapter. Every entry is a cost on every sync, so this list should stay empty for as long as possible. Every change is offered to upstream first, and its entry is removed when upstream releases its own.

Each entry holds:

- what it changes, and why Glyphox needs it;
- `- Commits:` followed by the commits in backticks, in the order they are cherry-picked onto a release branch;
- `- Files:` followed by the files it touches in backticks, which the sync pull request and the marker check read;
- the upstream issue or pull request that offers it to upstream;
- how to re-apply it after a sync conflicts with it;
- the test that proves it.

None.
