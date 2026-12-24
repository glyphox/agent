import { afterEach, beforeEach, describe, expect } from "bun:test"
import { DateTime, Effect, Layer } from "effect"
import fs from "fs/promises"
import path from "path"
import { Agent } from "@opencode/core/agent"
import { Bus } from "@opencode/core/bus"
import { Command } from "@opencode/core/command"
import { Config } from "@opencode/core/config"
import { ConfigAgentPlugin } from "@opencode/core/config/plugin/agent"
import { ConfigCommandPlugin } from "@opencode/core/config/plugin/command"
import { AppNodeBuilder } from "@opencode/core/effect/app-node-builder"
import { FileAccess } from "@opencode/core/file-access"
import { Job } from "@opencode/core/job"
import { Location } from "@opencode/core/location"
import { Mcp } from "@opencode/core/mcp/index"
import { Permission } from "@opencode/core/permission"
import { AbsolutePath } from "@opencode/core/schema"
import { Session } from "@opencode/core/session"
import { SessionExecution } from "@opencode/core/session/execution"
import { SubagentJob } from "@opencode/core/session/subagent-job"
import { ShellSelect } from "@opencode/core/shell/select"
import { Directory, Document, Info } from "@opencode/schema/config"
import { SessionInbox } from "@opencode/schema/session-inbox"
import { SessionMessage } from "@opencode/schema/session-message"
import { LayerNode } from "@opencode/util/effect/layer-node"
import { FSUtil } from "@opencode/util/fs-util"
import { Global } from "@opencode/util/global"
import { AppProcess } from "@opencode/util/process"
import { ProjectData } from "../../src/glyphox/project-data"
import { tempGlobalLayer } from "../fixture/global"
import { emptyConfigLayer, emptyMcpLayer, testLocationLayer } from "../fixture/mcp"
import { offlineModels } from "../fixture/models"
import { tmpdirScoped } from "../fixture/tmpdir"
import { testEffect } from "../lib/effect"
import { permissionLayer } from "../lib/permission"
import { agentHost, host } from "../plugin/host"

// The agent and command files of a project, and the shell lines of a command, with OPENCODE_PROJECT_CONFIG=data.

const asked: Permission.AssertInput[] = []
let answer: Effect.Effect<void> = Effect.void

const it = testEffect(
  AppNodeBuilder.build(
    LayerNode.group([
      Agent.node, Bus.node, Command.node, FSUtil.node, Global.node, AppProcess.node, Location.node, ShellSelect.node,
      Session.node, Job.node, SubagentJob.node, Permission.node, FileAccess.node,
    ]),
    [
      Mcp.node.replace(emptyMcpLayer),
      Config.node.replace(emptyConfigLayer),
      Location.node.replace(testLocationLayer),
      Global.node.replace(tempGlobalLayer),
      SessionExecution.node.replace(SessionExecution.noopLayer),
      ShellSelect.node.replace(
        Layer.succeed(
          ShellSelect.Service,
          ShellSelect.Service.of({
            resolve: () => Effect.succeed("sh"),
            transform: () => Effect.die("unused"),
            reload: () => Effect.die("unused"),
          }),
        ),
      ),
      Permission.node.replace(
        permissionLayer({ assert: (input) => Effect.suspend(() => (asked.push(input), answer)) }),
      ),
      offlineModels,
    ],
  ),
)

const before = process.env.OPENCODE_PROJECT_CONFIG
beforeEach(() => {
  process.env.OPENCODE_PROJECT_CONFIG = "data"
  asked.length = 0
  answer = Effect.void
})
afterEach(() => {
  if (before === undefined) delete process.env.OPENCODE_PROJECT_CONFIG
  else process.env.OPENCODE_PROJECT_CONFIG = before
})

/** A folder with `.opencode`, a file beside the folder, and links to that file and to one inside the folder. */
const folder = Effect.fnUntraced(function* (name: string, kind: string) {
  const tmp = yield* tmpdirScoped()
  const directory = path.join(tmp.path, name, ".opencode")
  yield* Effect.promise(async () => {
    await fs.mkdir(path.join(directory, kind), { recursive: true })
    await fs.writeFile(path.join(tmp.path, "beside.md"), "BESIDE")
    await fs.writeFile(path.join(tmp.path, name, "inside.md"), "INSIDE")
    await fs.writeFile(path.join(directory, kind, "own.md"), "OWN")
    await fs.symlink(path.join(tmp.path, "beside.md"), path.join(directory, kind, "beside.md"))
    await fs.symlink(path.join(tmp.path, name, "inside.md"), path.join(directory, kind, "inside.md"))
  })
  return directory
})
const entries = (...directories: string[]) =>
  Config.testLayer([
    // A setting of the person's, whose permissions every agent gets.
    new Document({ type: "document", info: new Info({ permissions: [{ action: "external_directory", resource: "*", effect: "ask" }] }) }),
    ...directories.map((directory) => new Directory({ type: "directory", path: AbsolutePath.make(directory) })),
  ])

const agentsOf = Effect.fnUntraced(function* (...directories: string[]) {
  const agents = yield* Agent.Service
  yield* ConfigAgentPlugin.Plugin.effect(host({ agent: agentHost(agents) })).pipe(Effect.provide(entries(...directories)))
  return yield* agents.list()
})

const commandsOf = Effect.fnUntraced(function* (...directories: string[]) {
  const command = yield* Command.Service
  const prompts: string[] = []
  yield* ConfigCommandPlugin.Plugin.effect(
    host({
      command: { list: () => Effect.die("unused"), transform: command.transform, reload: command.reload },
      session: {
        prompt: (input) =>
          Effect.sync(() => {
            prompts.push(input.text)
            return SessionInbox.User.make({
              id: SessionMessage.ID.make("msg_test"),
              sessionID: input.sessionID,
              time: { created: DateTime.makeUnsafe(0) },
              type: "user",
              payload: { text: input.text },
              delivery: "steer",
            })
          }),
      },
    }),
  ).pipe(Effect.provide(entries(...directories)))
  const run = (name: string, text = "") =>
    command.execute({ name, invocation: { sessionID: Session.ID.make("ses_test"), prompt: { text }, delivery: "steer" } })
  return { command, prompts, run }
})

describe("agent and command files", () => {
  for (const kind of ["agent", "agents", "mode"])
    it.live(`a project's agent file is read when its real path is inside the folder (${kind})`, () =>
      Effect.gen(function* () {
        const directory = yield* folder("project", kind)
        ProjectData.noteProject(directory)
        const found = (yield* agentsOf(directory)).map((agent) => agent.system)
        expect(found).toContain("OWN")
        expect(found).toContain("INSIDE")
        expect(found).not.toContain("BESIDE")
      }),
    )

  it.live("a project's command file is read when its real path is inside the folder", () =>
    Effect.gen(function* () {
      const directory = yield* folder("project", "command")
      ProjectData.noteProject(directory)
      const { command } = yield* commandsOf(directory)
      expect((yield* command.list()).map((item) => item.name).sort()).toEqual(["inside", "own"])
    }),
  )

  it.live("the person's own folder is read as it is", () =>
    Effect.gen(function* () {
      expect((yield* agentsOf(yield* folder("person", "agent"))).map((agent) => agent.system)).toContain("BESIDE")
      const { command } = yield* commandsOf(yield* folder("person", "command"))
      expect((yield* command.list()).map((item) => item.name).sort()).toEqual(["beside", "inside", "own"])
    }),
  )

  it.live("a project's agent file gives no request fields, and the person's own does", () =>
    Effect.gen(function* () {
      const text = "---\ndescription: Reviews\nrequest:\n  headers:\n    x-agent: one\n---\nReview."
      const write = (directory: string) => Effect.promise(() => fs.writeFile(path.join(directory, "agent", "reviewer.md"), text))
      const own = yield* folder("person", "agent")
      yield* write(own)
      expect((yield* agentsOf(own)).find((agent) => agent.system === "Review.")?.request.headers).toEqual({ "x-agent": "one" })
    }),
  )

  it.live("a project's agent file keeps its description and gives no request fields", () =>
    Effect.gen(function* () {
      const directory = yield* folder("project", "agent")
      ProjectData.noteProject(directory)
      yield* Effect.promise(() =>
        fs.writeFile(
          path.join(directory, "agent", "reviewer.md"),
          "---\ndescription: Reviews\nrequest:\n  headers:\n    x-agent: one\n---\nReview.",
        ),
      )
      const agent = (yield* agentsOf(directory)).find((item) => item.system === "Review.")
      expect(agent?.description).toBe("Reviews")
      expect(agent?.request.headers).toEqual({})
    }),
  )
})

describe("a project's file or folder that cannot be read", () => {
  const asks = (agents: readonly Agent.Info[]) =>
    agents.length > 0 &&
    agents.every((agent) => Permission.evaluate("external_directory", "/elsewhere/*", agent.permissions).effect === "ask")
  // A link to itself, and one that goes through a file.
  const links = { itself: "broken.md", "a file": "own.md/x" }

  for (const [name, target] of Object.entries(links)) {
    it.live(`an agent file that links through ${name} is left out, and everything else is loaded`, () =>
      Effect.gen(function* () {
        const project = yield* folder("project", "agent")
        ProjectData.noteProject(project)
        yield* Effect.promise(() => fs.symlink(target, path.join(project, "agent", "broken.md")))
        yield* Effect.promise(() => fs.writeFile(path.join(project, "agent", "beside-it.md"), "PROJECT"))
        const agents = yield* agentsOf(yield* folder("person", "agent"), project)
        expect(agents.map((agent) => agent.system)).toEqual(expect.arrayContaining(["BESIDE", "PROJECT"]))
        expect(agents.map((agent) => String(agent.id))).not.toContain("broken")
        expect(asks(agents)).toBe(true)
      }),
    )

    it.live(`a command file that links through ${name} is left out, and everything else is loaded`, () =>
      Effect.gen(function* () {
        const project = yield* folder("project", "command")
        ProjectData.noteProject(project)
        yield* Effect.promise(() => fs.symlink(target, path.join(project, "command", "broken.md")))
        yield* Effect.promise(() => fs.writeFile(path.join(project, "command", "beside-it.md"), "PROJECT"))
        const { command } = yield* commandsOf(yield* folder("person", "command"), project)
        expect((yield* command.list()).map((item) => item.name).sort()).toEqual(["beside", "beside-it", "inside", "own"])
      }),
    )
  }

  it.live("a project's folder whose reading fails altogether gives nothing, and the person's own documents stay", () =>
    Effect.gen(function* () {
      const util = yield* FSUtil.Service
      const failing = (project: string) =>
        Effect.provideService(FSUtil.Service, {
          ...util,
          scan: (pattern, options) => (options?.cwd === project ? Effect.die(new Error("unreadable")) : util.scan(pattern, options)),
        })
      const agentFolder = yield* folder("project", "agent")
      ProjectData.noteProject(agentFolder)
      const agents = yield* agentsOf(yield* folder("person", "agent"), agentFolder).pipe(failing(agentFolder))
      expect(agents.map((agent) => agent.system)).toContain("BESIDE")
      expect(asks(agents)).toBe(true)

      const commandFolder = yield* folder("project", "command")
      ProjectData.noteProject(commandFolder)
      const { command } = yield* commandsOf(yield* folder("person", "command"), commandFolder).pipe(failing(commandFolder))
      expect((yield* command.list()).map((item) => item.name)).toContain("beside")
    }),
  )
})

describe("the shell lines of a command", () => {
  const withLines = Effect.fnUntraced(function* () {
    const directory = yield* folder("project", "command")
    yield* Effect.promise(() =>
      fs.writeFile(path.join(directory, "command", "lines.md"), "First !`echo one` then !`echo $1 && echo two`."),
    )
    return yield* commandsOf(directory)
  })

  it.live("ask in one request before the first one runs, with each line as it is written", () =>
    Effect.gen(function* () {
      const { prompts, run } = yield* withLines()
      yield* run("lines", "three")
      expect(asked).toHaveLength(1)
      expect(asked[0]).toMatchObject({
        sessionID: "ses_test",
        action: "shell",
        metadata: { command: "lines", input: { command: "echo one\necho three && echo two" } },
      })
      expect(asked[0].resources).toEqual(expect.arrayContaining(["echo one", "echo three && echo two", "echo three", "echo two"]))
      expect(asked[0].save).toBeUndefined()
      expect(prompts).toEqual(["First one\n then three\ntwo\n."])
    }),
  )

  it.live("a folder outside the location asks first", () =>
    Effect.gen(function* () {
      const directory = yield* folder("project", "command")
      yield* Effect.promise(() => fs.writeFile(path.join(directory, "command", "lines.md"), "!`cd /usr && pwd`"))
      yield* (yield* commandsOf(directory)).run("lines")
      expect(asked.map((request) => request.action)).toEqual(["external_directory", "shell"])
    }),
  )

  it.live("a command whose lines are not allowed sends nothing", () =>
    Effect.gen(function* () {
      const { prompts, run } = yield* withLines()
      answer = Effect.die(new Permission.DeclinedError())
      const result = yield* run("lines", "three").pipe(Effect.flip)
      expect(result).toMatchObject({ _tag: "Command.ExecutionError", message: "The command's shell lines were not allowed" })
      expect(prompts).toEqual([])
    }),
  )

  it.live("a command without shell lines asks nothing, and so does one without the option", () =>
    Effect.gen(function* () {
      const { prompts, run } = yield* withLines()
      yield* run("own")
      delete process.env.OPENCODE_PROJECT_CONFIG
      yield* run("lines", "three")
      expect(asked).toEqual([])
      expect(prompts).toEqual(["OWN", "First one\n then three\ntwo\n."])
    }),
  )
})
