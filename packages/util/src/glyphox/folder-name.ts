/** The folder of Glyphox's agent inside each XDG directory and the temporary one. */
export const FOLDER_NAME = "glyphox"

/**
 * `OPENCODE_FOLDER_NAME` names that folder for a program that embeds the agent and has the data under another name, as
 * an earlier release left it. Only a plain name is taken, never a path, so the folder stays inside its directory.
 */
export function folderName(given: string | undefined) {
  return given && /^[a-z0-9][a-z0-9_-]*$/i.test(given) ? given : FOLDER_NAME
}
