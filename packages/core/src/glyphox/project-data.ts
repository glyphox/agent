export * as ProjectData from "./project-data.js"

import { Info } from "@opencode/schema/config"
import { ConfigAgent } from "@opencode/schema/config/agent"
import type { FSUtil } from "@opencode/util/fs-util"
import { containsDirectory } from "@opencode/util/path"
import { Effect } from "effect"
import path from "path"

/**
 * With `OPENCODE_PROJECT_CONFIG=data`, a project's own files give the agent what is data and nothing that runs or
 * redirects: its agents, its commands, its skills and the instruction files inside its folder. They do not give it a
 * plugin, a package to install, an MCP server, a provider's address or key, a value from the environment or from another
 * file, or an instruction file outside the folder or by URL. The person's own configuration is not affected.
 *
 * Unset or empty, nothing changes. Any other value is read as `data`, whatever its case or the spaces around it, and
 * `unknownSetting` gives a value that is not known for one warning in the log.
 */
const setting = () => (process.env.OPENCODE_PROJECT_CONFIG ?? "").trim().toLowerCase()
export const enabled = () => setting() !== ""

/** The variable's value when it is set to something other than `data`, which is read as `data` all the same. */
export const unknownSetting = () => (["", "data"].includes(setting()) ? undefined : process.env.OPENCODE_PROJECT_CONFIG)

/**
 * The folders that were loaded as a project's own. The fact is recorded where the configuration is loaded, so that
 * every filter decides by how a folder was found and not by where it lies: a folder above the opened one is the
 * project's too, and the person's own folders are never the project's, even when the opened folder contains them.
 */
const projects = new Set<string>()
export const noteProject = (directory: string) => void projects.add(path.resolve(directory))
export const isProject = (directory: string) => projects.has(path.resolve(directory))

/**
 * `OPENCODE_PROJECT_PLUGINS=1` keeps a project's own plugins all the same, for a team that writes them: the files in
 * its `plugin` and `plugins` folders and the `plugins` its file names.
 */
export const pluginsKept = () => ["1", "true"].includes((process.env.OPENCODE_PROJECT_PLUGINS ?? "").toLowerCase())

/**
 * Whether an agent or a command file found in a configuration folder is read. A project's is read when its real path is
 * inside the folder that holds the configuration folder.
 */
export const kept = Effect.fnUntraced(function* (
  fs: Pick<FSUtil.Interface, "resolve" | "realPath">,
  directory: string,
  file: string,
) {
  if (!enabled() || !isProject(directory)) return true
  return yield* inside(fs, yield* fs.resolve(path.dirname(path.resolve(directory))), file)
})

/** Whether a file's real path is inside a folder, given by its real path. A file without a real path is not. */
export const inside = (fs: Pick<FSUtil.Interface, "realPath">, folder: string, file: string) =>
  fs.realPath(file).pipe(
    Effect.map((real) => containsDirectory(folder, real)),
    Effect.orElseSucceed(() => false),
  )

/**
 * The agent files or the command files of a configuration folder. If their reading fails as a whole in a project's folder,
 * none of them is given, so the documents of every other source, with their permissions, are loaded all the same.
 */
export const guarded = <A, E, R>(directory: string, load: Effect.Effect<A[], E, R>): Effect.Effect<A[], E, R> =>
  !enabled() || !isProject(directory)
    ? load
    : load.pipe(
        Effect.catchDefect((defect) =>
          Effect.logWarning("a project's configuration folder was not read", { directory, defect }).pipe(
            Effect.as([] as A[]),
          ),
        ),
      )

/** An agent of a project without `request`, which holds headers and body fields for the provider. */
export function agentInfo(agent: ConfigAgent.Info) {
  const { request: _, ...data } = agent
  return ConfigAgent.Info.make(data)
}

/** Whether an `instructions` entry of a project's file names something inside the folder that holds the file. */
export function insideFolder(entry: string, directory: string) {
  if (/^[a-z][a-z0-9+.-]*:/i.test(entry) || entry.startsWith("~") || path.isAbsolute(entry)) return false
  const resolved = path.resolve(directory, entry)
  const relative = path.relative(directory, resolved)
  return relative !== "" && !relative.startsWith("..") && !path.isAbsolute(relative)
}

/** A project file's settings with only the keys that are data. */
export function dataInfo(info: Info, directory: string) {
  const instructions = info.instructions?.filter((entry) => insideFolder(entry, directory))
  return new Info({
    agents: info.agents && Object.fromEntries(Object.entries(info.agents).map(([id, agent]) => [id, agentInfo(agent)])),
    commands: info.commands,
    instructions: instructions?.length ? instructions : undefined,
    plugins: pluginsKept() ? info.plugins : undefined,
  })
}
