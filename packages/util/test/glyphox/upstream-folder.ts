// The tests of this package are opencode's, and they look for the agent's folders under opencode's name. They run with it,
// as a program that embeds the agent can (entry 6 of GLYPHOX.md), so that none of them is changed for Glyphox's.
process.env.OPENCODE_FOLDER_NAME ??= "opencode"
