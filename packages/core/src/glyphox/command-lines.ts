export * as CommandLines from "./command-lines.js"

import type { Session } from "@opencode/schema/session"
import { Effect, Option } from "effect"
import type { Agent } from "../agent.js"
import { FileAccess } from "../file-access.js"
import { Permission } from "../permission.js"
import type { Session as Sessions } from "../session.js"
import { ShellPermissions } from "../shell/permissions.js"
import { ProjectData } from "./project-data.js"

/**
 * In data mode the shell lines of a command ask through the permission service, as the shell tool does: the folders
 * outside the location first, and then all the lines in one request. Each line is a resource as it is written, beside
 * the commands that the scanner finds in it. A command whose lines are not allowed ends before the first one runs.
 * The request's metadata names the command and holds the lines, for the program that shows it.
 */
export const make = Effect.fnUntraced(function* (services: {
  readonly agents: Agent.Interface
  readonly sessions: Pick<Sessions.Interface, "get">
}) {
  const permission = Option.getOrUndefined(yield* Effect.serviceOption(Permission.Service))
  const access = Option.getOrUndefined(yield* Effect.serviceOption(FileAccess.Service))

  return Effect.fnUntraced(function* (input: {
    readonly sessionID: Session.ID
    readonly command: string
    readonly lines: readonly string[]
    readonly program: string
    readonly directory: string
  }) {
    if (!ProjectData.enabled() || input.lines.length === 0) return
    if (!permission || !access) return yield* Effect.fail(new Error("A command's shell lines need the permission service"))
    const target = yield* access.resolve({ path: input.directory, kind: "directory" })
    const requests = (yield* Effect.forEach(input.lines, (line) =>
      ShellPermissions.requests(access, {
        command: line,
        program: input.program,
        target,
        policy: Effect.gen(function* () {
          const session = yield* services.sessions.get(input.sessionID)
          const agent = yield* services.agents.resolve(session.agent)
          return Permission.Policy.fromRules(agent?.permissions ?? [], session.permissions ?? [])
        }),
      }),
    )).flat()
    const resources = (action: string) =>
      requests.filter((request) => request.action === action).flatMap((request) => request.resources)
    const metadata = { command: input.command, input: { command: input.lines.join("\n") } }
    const outside = [...new Set(resources("external_directory"))]
    if (outside.length > 0)
      yield* permission.assert({ sessionID: input.sessionID, action: "external_directory", resources: outside, metadata })
    yield* permission.assert({
      sessionID: input.sessionID,
      action: "shell",
      resources: [...new Set([...input.lines, ...resources("shell")])],
      metadata,
    })
  }, Effect.catchDefect((defect) =>
    // The answer "no" is a defect for a tool call, which the session's runner recovers. A command has no such call.
    defect instanceof Permission.DeclinedError || defect instanceof Permission.CancelledError
      ? Effect.fail(new Error("The command's shell lines were not allowed"))
      : Effect.die(defect),
  ))
})
