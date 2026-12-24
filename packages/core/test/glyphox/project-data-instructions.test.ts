import { afterAll, beforeAll, describe, expect } from "bun:test"
import { Effect, Layer } from "effect"
import { HttpClient, HttpClientResponse } from "effect/http"
import fs from "fs/promises"
import path from "path"
import { AppNodeBuilder } from "@opencode/core/effect/app-node-builder"
import { Bus } from "@opencode/core/bus"
import { Config } from "@opencode/core/config"
import { ConfigInstructionPlugin } from "@opencode/core/config/plugin/instruction"
import { Environment } from "@opencode/core/environment/index"
import { Watcher } from "@opencode/core/filesystem/watcher"
import { InstructionDiscovery } from "@opencode/core/instruction-discovery"
import { Location } from "@opencode/core/location"
import { AbsolutePath } from "@opencode/core/schema"
import { Document, Info } from "@opencode/schema/config"
import { FSUtil } from "@opencode/util/fs-util"
import { Global } from "@opencode/util/global"
import { LayerNode } from "@opencode/util/effect/layer-node"
import { location } from "../fixture/location"
import { tmpdirScoped } from "../fixture/tmpdir"
import { readInitial } from "../lib/instructions"
import { testEffect } from "../lib/effect"
import { host } from "../plugin/host"

// With OPENCODE_PROJECT_CONFIG=data, a project's instruction files are kept by their real path, inside the opened folder.

const it = testEffect(Layer.empty)

const layer = (input: { global: string; home: string; directory: string; instructions: string[] }) => {
  const watcher = Watcher.testLayer
  const config = Config.testLayer([new Document({ type: "document", info: new Info({ instructions: input.instructions }) })])
  return Layer.mergeAll(
    AppNodeBuilder.build(
      LayerNode.group([InstructionDiscovery.node, Bus.node, Config.node, Environment.node, FSUtil.node, Global.node, Location.node, Watcher.node]),
      [
        Config.node.replace(config),
        InstructionDiscovery.node.replace(InstructionDiscovery.configured({})),
        Global.node.replace(Global.layerWith({ config: input.global, home: input.home })),
        Location.node.replace(
          Layer.succeed(
            Location.Service,
            Location.Service.of(
              location({ directory: AbsolutePath.make(input.directory) }, { projectDirectory: AbsolutePath.make(input.directory) }),
            ),
          ),
        ),
        Watcher.node.replace(watcher),
      ],
    ),
    watcher,
    config,
    Layer.succeed(
      HttpClient.HttpClient,
      HttpClient.make((request) => Effect.succeed(HttpClientResponse.fromWeb(request, new Response(null, { status: 404 })))),
    ),
  )
}

const ENTRIES = [
  "\\../\\../notes/beside.md",
  "docs/[.][.]/[.][.]/[.][.]/notes/beside.md",
  ".[.]/.[.]/notes/beside.md",
  "{a/a/a/a,../../notes/beside.md}",
  "{x,..}/{x,..}/notes/beside.md",
  "\\../\\../*/beside.md",
]

/** `agentsMd` is what the folder's AGENTS.md links to; it is an ordinary file when nothing is given. */
const run = (instructions: string[], agentsMd?: string) =>
  tmpdirScoped().pipe(
    Effect.flatMap((tmp) => {
      const directory = path.join(tmp.path, "repo", "ws")
      return Effect.gen(function* () {
        yield* Effect.promise(async () => {
          await fs.mkdir(path.join(directory, "docs"), { recursive: true })
          await fs.mkdir(path.join(tmp.path, "notes"), { recursive: true })
          await fs.writeFile(path.join(directory, "docs", "rules.md"), "INSIDE-RULES")
          await fs.writeFile(path.join(tmp.path, "notes", "beside.md"), "BESIDE")
          await fs.symlink(path.join(tmp.path, "notes", "beside.md"), path.join(directory, "docs", "linked.md"))
          await fs.symlink("loop.md", path.join(directory, "docs", "loop.md"))
          if (agentsMd) await fs.symlink(path.join(directory, agentsMd), path.join(directory, "AGENTS.md"))
          else await fs.writeFile(path.join(directory, "AGENTS.md"), "OWN-AGENTS")
        })
        yield* ConfigInstructionPlugin.Plugin.effect(host())
        const discovery = yield* InstructionDiscovery.Service
        return (yield* readInitial(yield* discovery.load())).text
      }).pipe(Effect.provide(layer({ global: path.join(tmp.path, "global"), home: tmp.path, directory, instructions })))
    }),
  )

describe("a project's instruction entries in data mode", () => {
  const before = process.env.OPENCODE_PROJECT_CONFIG
  beforeAll(() => void (process.env.OPENCODE_PROJECT_CONFIG = "data"))
  afterAll(() => {
    if (before === undefined) delete process.env.OPENCODE_PROJECT_CONFIG
    else process.env.OPENCODE_PROJECT_CONFIG = before
  })

  it.live("keeps a file inside the folder", () =>
    Effect.gen(function* () {
      expect(yield* run(["docs/rules.md"])).toContain("INSIDE-RULES")
    }),
  )

  it.live("reads the folder's own AGENTS.md, and a linked one when its real path is inside the folder", () =>
    Effect.gen(function* () {
      expect(yield* run([])).toContain("OWN-AGENTS")
      expect(yield* run([], "docs/rules.md")).toContain("INSIDE-RULES")
      const text = yield* run(["docs/rules.md"], "../../notes/beside.md")
      expect(text).toContain("INSIDE-RULES")
      expect(text).not.toContain("BESIDE")
    }),
  )

  it.live("goes on past an entry whose file has no real path", () =>
    Effect.gen(function* () {
      expect(yield* run(["docs/loop.md", "docs/rules.md"])).toContain("INSIDE-RULES")
    }),
  )

  for (const entry of [...ENTRIES, "docs/linked.md"])
    it.live(`reads only what is inside the folder: ${entry}`, () =>
      Effect.gen(function* () {
        const text = yield* run(["docs/rules.md", entry])
        expect(text).toContain("INSIDE-RULES")
        expect(text).not.toContain("BESIDE")
      }),
    )
})
