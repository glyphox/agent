# Glyphox Agent

Glyphox Agent is a fork of [opencode](https://github.com/anomalyco/opencode), the open-source coding agent. Chronosieve maintains it to build the agent that runs inside the Assistant of Glyphox, a low-code platform for Visual Studio Code.

The fork follows upstream closely. Every week it takes upstream's `dev` branch through a reviewed pull request, merged with a merge commit, and it carries upstream's release tags unchanged. Glyphox's own changes are kept as few as possible, each one marked in the code and recorded in [GLYPHOX.md](GLYPHOX.md), and each one is offered to upstream first.

Glyphox's builds are made from upstream's release tags, as `v<upstream version>-glyphox.<n>`, and are published as this repository's GitHub Releases. The program is named `glyphox-agent` and shows Glyphox Agent's name and logo; the packages, the configuration folders and the behaviour are opencode's as they are.

## Licence

The code is opencode's, under the MIT licence in [LICENSE](LICENSE). Glyphox's changes are under the same licence. This fork is not affiliated with or endorsed by opencode's authors.

## Where to find more

- [GLYPHOX.md](GLYPHOX.md) states how the fork is kept, the settings that differ from a plain fork, the marker convention, and every change Glyphox carries.
- Upstream's own README, with opencode's documentation, is at [github.com/anomalyco/opencode](https://github.com/anomalyco/opencode).
- A problem with opencode itself belongs in upstream's issue tracker.
