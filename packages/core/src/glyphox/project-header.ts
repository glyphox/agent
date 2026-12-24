export * as ProjectHeader from "./project-header.js"

/**
 * `x-opencode-project` identifies the repository to OpenCode's own service. With `OPENCODE_PROJECT_HEADER=own` it is sent
 * to OpenCode's own providers only. The session headers, which let a gateway keep a conversation on one backend, are sent
 * as before. Unset or empty, every provider receives it. Any other value is read as `own`, and `unknownSetting` gives it
 * for one warning in the log.
 */
const setting = () => (process.env.OPENCODE_PROJECT_HEADER ?? "").trim().toLowerCase()
export const ownOnly = () => setting() !== ""

/** The variable's value when it is set to something other than `own`, which is read as `own` all the same. */
export const unknownSetting = () => (["", "own"].includes(setting()) ? undefined : process.env.OPENCODE_PROJECT_HEADER)

/** Whether a request to this provider carries the project's identifier. */
export function sent(providerID: string) {
  return !ownOnly() || providerID === "opencode" || providerID.startsWith("opencode-")
}
