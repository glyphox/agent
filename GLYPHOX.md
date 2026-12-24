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

A change can meet other lines on `dev` than in a release. It then has two commits. The entry's `- Commits:` line lists the one for the releases of 2.6.3, and the entry names the one on `dev`. The listed ones are kept on the branch `glyphox/agent-5-release`, where the release looks them up, so that branch stays.

A build reports upstream's version, so `glyphox-agent --version` says `Glyphox Agent 2.6.3` for `v2.6.3-glyphox.2`. Glyphox's build number lives in the tag, the storage path and the IDE's pin. The program shows Glyphox's name and logo, and its file is `glyphox-agent` (the changes below). Everything else is opencode's as it is: the packages, the build targets, the configuration folders except their name (entry 6), the environment variables, the providers and the behaviour, so that the weekly sync stays cheap. The Assistant's own agents and commands come through configuration, never through a change here.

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
- **The `dev` branch is protected** by the ruleset `dev`. A pull request needs the `glyphox/contract` status before it merges. It does not have to be up to date with `dev`, because updating a sync branch would make a new head without a contract result. Merge commits are allowed and a linear history is not required. Nobody pushes to `dev` directly. The repository's administrators are on the ruleset's bypass list "For pull requests only": in an emergency they can merge a pull request without the status, but they cannot push to `dev` directly.
- **Two tag rulesets protect `v*` tags.** The ruleset `tags-create` restricts creations, and only the GitHub App "Glyphox Agent Sync" is on its bypass list, so only the App can create a `v*` tag. The ruleset `tags-immutable` restricts updates and deletions and blocks force pushes, and nobody is on its bypass list, so nobody can move or delete a `v*` tag once it exists, the App and the administrators included. An upstream tag here therefore always names the commit it was pushed with, which is the commit it names upstream.
- **The branches `glyphox/agent-*-release` are protected** by the ruleset `release-commits`, which restricts deletions and blocks force pushes. They hold the commits that a release cherry-picks and that are on no other branch.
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

### 1. The program file is `glyphox-agent`

`build.ts` writes the executable as `bin/glyphox-agent` (`glyphox-agent.exe` on Windows) and gives the command line the same name in its help, and `pack.ts` archives that file, so a process list shows Glyphox's name. The build targets, the npm package names (`@opencode/cli-<platform>`) and the npm wrapper's `opencode` command are unchanged.

- Commits: `90bfc28a32b6149de1ef2ea76348255030ddc2da`
- Files: `packages/cli/script/build.ts`, `packages/cli/script/pack.ts`
- Upstream: not offered. It is Glyphox's own name.
- Re-apply after a conflict: keep `const executable = "glyphox-agent"` beside `const binary` in `build.ts`, and use it for the `outfile`, `executableName` and `OPENCODE_CLI_NAME`. Keep `binary: "glyphox-agent"` in `pack.ts`'s first `packDistribution`.
- Test: the release workflow runs `bin/glyphox-agent --version`; the IDE's pin records the file name its tarball holds.

### 2. Glyphox Agent's name and logo

The program shows Glyphox's identity wherever it shows its own. `--version` prints `Glyphox Agent <version>` (`packages/cli/src/index.ts`). The terminal interface draws Glyphox's mark, the G in the theme's text colour and the `>` and `_` in Glyphox's orange `#F0522D`, beside the word "glyphox" in the block letters of opencode's own logo, on its start screen and in the stats view (`packages/tui/src/glyphox/logo.tsx`, imported by `routes/home.tsx` and `feature-plugins/system/stats.tsx`), and its terminal title says "Glyphox Agent". The browser interface's title and Home Screen name are "Glyphox Agent", and its icons are Glyphox's tile and mark. Its connect screen (`connect_screen/view.rs`, 40 rectangles) and its loading splash (`shell/view/splash.rs`, eight outline paths) draw Glyphox's mark and wordmark in the same 234×42 box, generated from the terminal logo's pixels, so no geometry changes. The New Session screen's wordmark stays opencode's: it is the browser's Easter egg, whose pin board and lodger are built around the letters' positions.

- Commits: `55e58fc878e9e1031daafb18e11caf277fc40655`
- Files: `packages/cli/src/index.ts`, `packages/tui/src/routes/home.tsx`, `packages/tui/src/feature-plugins/system/stats.tsx`, `packages/tui/src/app.tsx`, `packages/tui/src/mini/runtime.lifecycle.ts`, `packages/desktop/apps/web/index.html`, `packages/desktop/apps/web/pwa/manifest.webmanifest`, `packages/desktop/apps/web/pwa/icons/apple-touch-icon.png`, `packages/desktop/apps/web/pwa/icons/favicon-32.png`, `packages/desktop/apps/web/pwa/icons/favicon-96.png`, `packages/desktop/apps/web/pwa/icons/icon-192.png`, `packages/desktop/apps/web/pwa/icons/icon-512.png`, `packages/desktop/apps/web/pwa/icons/maskable-192.png`, `packages/desktop/apps/web/pwa/icons/maskable-512.png`, `packages/desktop/apps/desktop/src/workspace/servers/connect_screen/view.rs`, `packages/desktop/apps/desktop/src/shell/view/splash.rs`
- Upstream: not offered. It is Glyphox's own identity.
- Re-apply after a conflict: in `index.ts`, keep the `--version` block after `loggedArgs`. In `home.tsx` and `stats.tsx`, import `Logo` from the `glyphox/logo` module. In `app.tsx` and `runtime.lifecycle.ts`, the terminal titles say "Glyphox Agent" where upstream's say "OpenCode" or "OC". In `connect_screen/view.rs` and `splash.rs`, keep the marked `RECTS` and `WORDMARK_PATHS` blocks; if upstream changes the box, draw the mark again in the new one. Take upstream's versions of the PNG icons and the two web files, then write Glyphox's title, name and icons again (the icons are drawn from `packages/vscode/media/icon-tile.svg` in `glyphox/platform`).
- Test: `glyphox-agent --version` prints `Glyphox Agent <version>`; the start screen shows the mark (screenshots in the pull request).

### 3. The opened directory can be the project's boundary

`OPENCODE_PROJECT_BOUNDARY=directory` makes the project's directory the Location's own directory instead of the git or Mercurial worktree it sits in. Every boundary that reads that directory then stops there: a path elsewhere in the repository asks `external_directory` (`file-access.ts`), instruction files are read from the directory only, never from its ancestors up to the worktree or the home folder (`config/plugin/instruction.ts`), and project config directories are read from the directory only (`config/discovery.ts`). The project keeps the repository's id, canonical directory and VCS store, so sessions, saved approvals and snapshots are unchanged. Unset, or any other value, is upstream's behaviour. Glyphox needs it because the Assistant works in a person's workspace folder, which may sit inside a larger repository: without it the whole repository, and every `AGENTS.md` or `CLAUDE.md` above the folder, reached the model with no approval (`glyphox/platform`, `docs/plans/assistant-on-opencode.md`, decision 4 as amended on 2026-12-21). It is a server option read from the environment, as `OPENCODE_DISABLE_CLAUDE_CODE_PROMPT` is, rather than a configuration flag, because configuration is itself discovered from the project.

- Commits: `389d7db4e41a1b4e6ff89453add7cd4d2788baeb`
- Files: `packages/server/src/options.ts`, `packages/server/src/routes.ts`, `packages/cli/src/server-process.ts`, `packages/core/src/project.ts`, `packages/core/src/config.ts`, `packages/core/src/config/discovery.ts`, `packages/core/src/config/plugin/instruction.ts`, `packages/core/src/instruction-discovery.ts`, `packages/core/test/glyphox/project-boundary.test.ts`
- Upstream: to be offered as an issue with this change, once the owner approves the release.
- Re-apply after a conflict: keep the `project.boundary` server option and its environment variable beside `instructions` in `options.ts` and `server-process.ts`, and its three hand-offs in `routes.ts` (`Project.configured`, `Config.configured`, `InstructionDiscovery.configured`). In `project.ts`, keep `resolve` as the wrapper over `resolveWorktree` that replaces only `directory`, and the `DirectoryBoundary` reference provided in `configured`. In `config/discovery.ts` and `config/plugin/instruction.ts`, keep the one condition each that stops at the Location's directory.
- Test: `packages/core/test/glyphox/project-boundary.test.ts`; and in `glyphox/platform`, the probes in the session's report and the Assistant's boundary drive on a build of the release.

### 4. A sign-in names Glyphox, never the agent

A person who signs in to a provider from Glyphox's Assistant never reads the agent's name. Glyphox needs this because a browser sign-in shows pages Glyphox does not draw (`glyphox/platform`, `docs/plans/assistant-on-opencode.md`, §13.12). The names and the wordmark live in `packages/core/src/glyphox/sign-in.ts`, so a later rename is one edit.

- The callback page that a browser lands on after every loopback sign-in (`oauth/page.ts`) says "Glyphox is now connected to …". Its title, its in-browser script and its wordmark say Glyphox too. The wordmark is Glyphox's mark and wordmark in opencode's 234×42 box, drawn from the same rectangles as entry 2's connect screen.
- An MCP server's dynamic client registration (`mcp/oauth.ts`) sends `client_name` "Glyphox" and `client_uri` https://glyphox.com, and no logo. opencode's client metadata document at opencode.ai is never used. A server that accepts such documents is registered with dynamically, until Glyphox publishes its own document (`GlyphoxSignIn.clientMetadataUrl`).
- An MCP server's owner reads Glyphox's name too, whether or not the server needs a sign-in. The requests to the server and to its sign-in send the `User-Agent` `Glyphox/<version>` (`loggedFetch` in `mcp/oauth.ts`; a `User-Agent` in the server's own `headers` wins), and `initialize` sends `clientInfo` with the name Glyphox (`server/src/routes.ts`, and the defaults in `mcp/client.ts` and `mcp/oauth.ts`). The version is the agent's. For every other request, see entry 6. The commit listed for this is the one for the releases of 2.6.3; `dev` holds the same change in `c5ceaee5`, against a `loggedFetch` that 2.6.3 does not have.
- LiteLLM's dynamic registration and the instructions it shows say Glyphox (`plugin/provider/litellm.ts`), and so does ChatGPT's `agent_name_hint` (`plugin/provider/chatgpt.ts`).

The OAuth apps that opencode's makers registered with GitHub, Google, DigitalOcean, GitLab, Poe and xAI still show opencode's name on those providers' own pages, and this change cannot alter them. Glyphox's Assistant does not offer those sign-ins.

- Commits: `68231afb25997c27a35ae728bec9faa8c13f7ff1`, `2987ec32cf663f9e4fb07a49e55ab62944128738`
- Files: `packages/core/src/oauth/page.ts`, `packages/core/src/mcp/oauth.ts`, `packages/core/src/plugin/provider/litellm.ts`, `packages/core/src/plugin/provider/chatgpt.ts`, `packages/core/test/mcp/oauth.test.ts`, `packages/core/test/oauth-page.test.ts`, `packages/core/test/plugin/provider-chatgpt.test.ts`, `packages/core/src/glyphox/sign-in.ts`, `packages/core/test/glyphox/sign-in-names.test.ts`, `packages/core/src/mcp/client.ts`, `packages/server/src/routes.ts`, `packages/core/test/glyphox/mcp-names.test.ts`
- Upstream: not offered. It is Glyphox's own name.
- Re-apply after a conflict:
  - In `page.ts`, keep the `GlyphoxSignIn` import, and `const WORDMARK = GlyphoxSignIn.wordmark` in place of opencode's drawing. Write `${GlyphoxSignIn.name}` wherever upstream's messages, title or script say "OpenCode".
  - In `mcp/oauth.ts`, keep `client_name` and `client_uri` from `GlyphoxSignIn`, with no `logo_uri`. Keep the `GlyphoxSignIn.clientMetadataUrl !== undefined` condition that opens `cimd`, and `GlyphoxSignIn.clientMetadataUrl` as the URL passed.
  - In `loggedFetch` (`mcp/oauth.ts`), keep the marked block: the configured headers for the server's own origin, then the request's, then `GlyphoxSignIn.mcpUserAgent()` where no `User-Agent` is set. In the three places `clientInfo` is written, the name is `GlyphoxSignIn.name`.
  - In `litellm.ts` and `chatgpt.ts`, the name is `GlyphoxSignIn.name`.
  - In the three upstream tests, the expected name is Glyphox's, and the CIMD case expects a dynamic registration.
- Test: `packages/core/test/glyphox/sign-in-names.test.ts`, which checks every state of the callback page; `packages/core/test/glyphox/mcp-names.test.ts`, which checks the `User-Agent` and `clientInfo`; upstream's `mcp/oauth.test.ts`, `oauth-page.test.ts` and `provider-chatgpt.test.ts`. In `glyphox/platform`, the Assistant offers a sign-in again only once its pages have been seen (`NAMELESS_SIGN_INS`).

### 5. GitHub Copilot's sign-in asks with Glyphox's own GitHub App

GitHub's device page names the app that asks. Upstream's sign-in asks with its makers' OAuth app, so the page reads "Authorize OpenCode". `GITHUB_COPILOT_OAUTH_CLIENT_ID` names the client the device flow asks with. Unset, the client is upstream's and nothing else changes. Glyphox sets it to its GitHub App "Glyphox Assistant", owned by the `glyphox` organisation (client id `Iv23li7662fo9YKSqJDU`, which is public). That app has the device flow on, no permissions and no client secret. Glyphox needs this because a person never reads the agent's name (`glyphox/platform`, `docs/plans/assistant-on-opencode.md`, §13.12).

A GitHub App's user token can expire: the access token after eight hours and the refresh token after six months. GitHub then answers the device flow with `refresh_token` and `expires_in`, and a device-flow token refreshes without a client secret (GitHub's "Refreshing user access tokens"). Such a token is stored with its refresh token and its expiry, and the method's `refresh` renews it with the client that issued it, which is recorded on the credential as `metadata.clientID` when it is not upstream's. A token without `expires_in` is stored as upstream stores it, as its own refresh value and never expiring. A Copilot request carries the access token of a token that expires, never its refresh token. The logic is in `packages/core/src/glyphox/copilot.ts`.

- Commits: `652b9b22864391cc01ce53a093c440956ab82b60`, `ba9337f9c4efe71fba50e499c9fb1c894aa2d9cb`
- Files: `packages/core/src/plugin/provider/github-copilot.ts`, `packages/core/src/glyphox/copilot.ts`, `packages/core/test/glyphox/copilot-client.test.ts`, `packages/core/test/glyphox/copilot-flow.test.ts`
- Upstream: could be offered as an issue, since a configurable client id helps any fork or organisation that runs its own app. Not yet offered.
- Re-apply after a conflict: in `github-copilot.ts`, keep the `GlyphoxCopilot` import; the three optional fields on `Token` (`refresh_token`, `expires_in`, `error_description`); `const client = GlyphoxCopilot.clientID(clientID)` in `authorize`, used for both the device request and the token poll; the marked block that builds the credential from `GlyphoxCopilot.tokenFields` with `...issued` in its metadata; the marked `refresh` on the method registration; and `copilotToken` returning `GlyphoxCopilot.bearer(credential)` for a sign-in, which is the access token of a token that expires and upstream's stored `refresh` otherwise; and the two marked exports, `copilotOAuth` and `copilotToken`, which the flow test uses.
- Test: `packages/core/test/glyphox/copilot-client.test.ts` for the rules, and `packages/core/test/glyphox/copilot-flow.test.ts`, which runs the sign-in and its renewal through the plugin's own method against a stand-in for GitHub. The flow test fails if a request carries the refresh token, which the first build did. In `glyphox/platform`, `COPILOT_SIGN_IN_ENV` in `packages/vscode/src/assistant/agent/configViews.ts`, and a real sign-in on a test build by a person with Copilot. The Assistant offers the sign-in only after such a sign-in has reached a Copilot model.

### 6. The agent's folders, its shell helper and its name to other services say Glyphox

A person read "opencode" in the path of the temporary folder and of a saved output, in a process list, and on the pages of services that the agent asks. Glyphox needs this in the agent because the folder name is one constant that no configuration reaches.

- The folder inside each XDG directory and the temporary directory is `glyphox` (`global.ts`). `OPENCODE_FOLDER_NAME` names another one: a plain name, never a path. The Assistant always sets it. It links an earlier release's `opencode` folder to the new name, so no data is moved, and where the link cannot be made it names `opencode` and the agent works in the existing folder. The file names inside the folder and the names of the other `OPENCODE_` variables are unchanged.
- The embedded shell helper is installed and started as `glyphox-pty`. Its socket folder, `/tmp/opencode-pty-<uid>`, is compiled into the npm package `@opencode/pty` and keeps its name.
- The page reader's User-Agent is `Glyphox-User`, and `glyphox` on the second try.
- The User-Agent starts with `glyphox/`, with two exceptions, where it starts with `opencode/`. The first is OpenCode's own service, which reads it to tell which client a member runs: the providers `opencode` and `opencode-*`, the service's own calls, the model catalogue and every address of `opencode.ai`. The second is a ChatGPT sign-in, because its client is registered by opencode and the same requests carry `originator: opencode`: the session's requests and the sign-in's own calls say one name. The generate service's requests of a ChatGPT sign-in (a decision, speech) choose by the provider's id and start with `glyphox/`.
- These services are told opencode's name in a form of their own, which this change leaves: `google-ai-plan.ts` (a plain `opencode/<version>`), `perplexity.ts` (`X-Pplx-Integration`), `attribution.ts` (Cerebras, NVIDIA and LLM Gateway), `openrouter.ts` (`HTTP-Referer` and `X-Title`), `xai.ts` (the `referrer` of the device sign-in, beside opencode's registered client id) and `plugin/websearch/tinyfish.ts` (the client name in its own `initialize`). The Assistant replaces the application's headers itself on model requests (`identity.ts` in `glyphox/platform`).
- Three paths keep opencode's name on purpose: the default registration file of `@opencode/client` (`packages/client/src/service-probe.ts`; the agent's own commands pass the file, and Glyphox connects by the address that `serve` prints), `~/.opencode/plan` (`plugin/plan.ts`), and the system-wide configuration and managed-policy locations (`config/discovery.ts`).
- A command gets `AI_AGENT=glyphox` and `GLYPHOX=1`, in place of `AI_AGENT=opencode` and `OPENCODE=1`.

- Commits: `c67d520670a32c3fe74ecd2d7a555702f0bf4f11`
- On `dev`: `98b7f0f183c6abd1c1fd78a4c35cd0fd38798f6f`
- Files: `packages/cli/bunfig.toml`, `packages/cli/test/auth.test.ts`, `packages/cli/test/glyphox/upstream-folder.ts`, `packages/core/src/app.ts`, `packages/core/src/effect/app-node-platform.ts`, `packages/core/src/generate.ts`, `packages/core/src/models-dev.ts`, `packages/core/src/persistent-pty/binary.bun.ts`, `packages/core/src/plugin/provider/chatgpt.ts`, `packages/core/src/plugin/provider/openai-subscription-models.ts`, `packages/core/src/plugin/provider/openai.ts`, `packages/core/src/plugin/provider/opencode.ts`, `packages/core/src/session/model-request.ts`, `packages/core/src/tool/plugin/shell.ts`, `packages/core/src/tool/plugin/webfetch.ts`, `packages/core/test/app.test.ts`, `packages/core/test/plugin/provider-openai.test.ts`, `packages/core/test/tool-shell.test.ts`, `packages/core/test/tool-webfetch.test.ts`, `packages/server/bunfig.toml`, `packages/server/test/glyphox/upstream-folder.ts`, `packages/util/bunfig.toml`, `packages/util/src/global.ts`, `packages/util/src/glyphox/folder-name.ts`, `packages/util/test/glyphox/folder-name.test.ts`, `packages/util/test/glyphox/upstream-folder.ts`
- Upstream: not offered. It is Glyphox's own name.
- Re-apply after a conflict:
  - In `global.ts`, keep `const app = folderName(process.env.OPENCODE_FOLDER_NAME)`. A new upstream path that spells "opencode" itself, instead of using `Global`, splits the data.
  - In `binary.bun.ts`, keep both `glyphox-pty` names.
  - In `app.ts`, keep the four functions. `useragentFor` is for a request whose provider is known (`model-request.ts`, and the two calls in `generate.ts`), `useragentForUrl` for one whose address is known (`models-dev.ts`, `app-node-platform.ts`), and `consoleUseragent` for `plugin/provider/opencode.ts` and the ChatGPT requests in `openai.ts`, `chatgpt.ts` and `openai-subscription-models.ts`. A new caller of `App.useragent` must choose among them; the marker check counts the callers.
  - In `tool/plugin/shell.ts`, a command gets `GLYPHOX=1` and `AI_AGENT=glyphox`. In `tool/plugin/webfetch.ts`, the two User-Agents are Glyphox's.
  - `app.test.ts`, `tool-shell.test.ts` and `tool-webfetch.test.ts` expect these values.
  - Upstream's tests in `util`, `cli` and `server` look for the folders under opencode's name. `test/glyphox/upstream-folder.ts`, loaded by each package's `bunfig.toml`, sets `OPENCODE_FOLDER_NAME` for them, so they stay as upstream wrote them. A test that starts a program with Bun must pass `env: process.env` on.
- Test: `packages/util/test/glyphox/folder-name.test.ts`, `packages/core/test/app.test.ts`, `tool-webfetch.test.ts` and `tool-shell.test.ts`; in `glyphox/platform`, `folders.test.ts` and the contract test on a build of the release.

### 7. A loopback server answers only requests that name a local address

With `OPENCODE_SERVER_LOCAL_HOSTS_ONLY=1`, a server that listens on a loopback address refuses, with 403, a request whose Host header is not a loopback name. The check comes before the password or anything else is read, except that a CORS preflight is answered first, for which no handler runs. It is off unless set, because a server reached through a tunnel is named by the tunnel's host. Glyphox starts the agent on 127.0.0.1 and sets the variable.

- Commits: `6297428a833954d691a2dfbd7da7b73b4afd8428`
- On `dev`: `844adb5118d4ce3b8923747b863b514a23e4c7aa`
- Files: `packages/cli/src/server-process.ts`, `packages/server/src/glyphox/request-host.ts`, `packages/server/src/options.ts`, `packages/server/src/process.ts`, `packages/server/test/glyphox/request-host.test.ts`
- Upstream: to be offered.
- Re-apply after a conflict: keep the `localHostsOnly` option in `options.ts`, its one line in `server-process.ts` that reads the variable, and `RequestHost.middleware` directly after `RequestSite.middleware` in `process.ts`.
- Test: `packages/server/test/glyphox/request-host.test.ts`; in `glyphox/platform`, the contract test's case about the Host header.

### 8. A project's own files give the agent data, and nothing that runs

With `OPENCODE_PROJECT_CONFIG=data`, the agent reads a project's agents, commands, skills and the instruction files inside its folder, and takes nothing else from the project's configuration: no plugin, no package, no MCP server, no provider setting, no value of the environment or of another file, and no instruction file by URL. The folder's AGENTS.md, a named instruction file, an agent file and a command file are kept by their real path, inside the folder. A project's agent gives no `request` (headers and body fields for the provider). An agent file or a command file without a real path is left out, and if the reading of the agent files or of the command files in a project's configuration folder fails as a whole, none of those files is given, so the agents, the commands and the permissions of every other source are loaded as before. A folder is the project's by how the configuration loaded it. Unset or empty, the agent behaves as upstream's does; any other value turns the rule on, and a value other than `data` is reported in the log. `OPENCODE_PROJECT_PLUGINS=1` keeps the project's plugins. The person's own configuration is loaded as before.

In the same mode the shell lines of a command file ask through the permission service before the first one runs, as the shell tool does, so the session's and the agent's rules decide them. This holds for every command, the person's own too, so that it does not depend on where a command came from. A folder outside the location is asked about first (`external_directory`), as for any shell command, and then the lines are one `shell` request. Both carry the command's name and the lines in their metadata and name no tool call. A command whose lines are not allowed ends with an error, and no message is sent.

Glyphox sets the first variable always and the second from a setting.

With `OPENCODE_PROJECT_HEADER=own`, the header `x-opencode-project`, a stable identifier of the repository, is sent only to OpenCode's own providers (`opencode` and ids that start with `opencode-`). The session headers are sent as before. Any value but an empty one is read as `own`, and one that is not known is reported in the log. Glyphox sets it always.

- Commits: `35b90a6a9e60a4853746da464a423ee4f239321f`
- On `dev`: `5e6222f5d861bc86c42020e859f70f701a1dd425`
- Files: `packages/core/src/config.ts`, `packages/core/src/config/plugin/agent.ts`, `packages/core/src/config/plugin/command.ts`, `packages/core/src/config/plugin/instruction.ts`, `packages/core/src/config/plugin/source.ts`, `packages/core/src/glyphox/command-lines.ts`, `packages/core/src/glyphox/project-data.ts`, `packages/core/src/glyphox/project-header.ts`, `packages/core/src/session/model-request.ts`, `packages/core/test/glyphox/project-data-files.test.ts`, `packages/core/test/glyphox/project-data-instructions.test.ts`, `packages/core/test/glyphox/project-data-load.test.ts`, `packages/core/test/glyphox/project-data.test.ts`, `packages/core/test/glyphox/project-header.test.ts`
- Upstream: to be offered.
- Re-apply after a conflict: in `config.ts`, `loadFile` and `loadDirectory` take `project`, which every load of a project's own file or folder passes as true (`sources.direct` and `sources.project`), and `loadDirectory` notes the folder. A new way to load a project's file must pass it too; the marker check counts the calls. In `source.ts`, keep the filter that leaves out a folder that was noted. In `instruction.ts`, keep the two marked blocks that compare the real path. In `agent.ts`, keep the filter before a file is read, `guarded` around each folder in `load`, and `agentInfo` on what a project's file gives. In `command.ts`, keep the filter in `loadDirectory`, `guarded` in `load`, and the one `ask` in `evaluateTemplate`, before the first line runs; a new place that runs a command's lines must ask too. A new reader of an agent's `request` changes nothing for a project, as long as both places drop it. In `model-request.ts`, keep the condition around `x-opencode-project`, beside entry 6's `User-Agent` line.
- Test: `project-data.test.ts`, `project-data-files.test.ts`, `project-data-instructions.test.ts`, `project-data-load.test.ts` and `project-header.test.ts` in `packages/core/test/glyphox`; in `glyphox/platform`, the contract test's case about what a project brings.

### 9. Front matter is YAML or JSON

An agent, a command and a skill file are documents, so their front matter is read as YAML or JSON and in no other language. It holds always, with no variable.

- Commits: `5e40217de81eef472ff7d0a0ac33452dfe657b65`
- On `dev`: `af9fd083d998b1b8ff67e62f327d787a70c0b045`
- Files: `packages/core/src/config/markdown.ts`, `packages/core/test/glyphox/front-matter.test.ts`
- Upstream: to be offered.
- Re-apply after a conflict: in `markdown.ts`, keep the marked block that builds `options`, and every call of the parser passes them; the marker check counts the calls.
- Test: `packages/core/test/glyphox/front-matter.test.ts`, which goes through every language that the parser knows; in `glyphox/platform`, the contract test's case about front matter.

## Building in a sandbox that cannot reach Bun's releases

`packages/cli/script/build.ts` downloads the Bun release named by `BUN_COMPILE_RELEASE` from GitHub's API, and a sandbox that blocks that API stops there with "Failed to resolve Bun release …: 403". Unset `BUN_COMPILE_RELEASE`, and the build compiles with the Bun that runs it. That Bun's version should be the one the release names. For example:

    bun install --frozen-lockfile
    cd packages/cli && unset BUN_COMPILE_RELEASE && OPENCODE_VERSION=2.6.3 OPENCODE_CHANNEL=glyphox-sync OPENCODE_TARGET=linux-x64 bun run script/build.ts --skip-web-ui

Such a build is for testing only, and is never uploaded. A release builds on its runner with the named Bun.
