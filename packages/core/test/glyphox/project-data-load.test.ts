import { afterEach, beforeEach, expect } from "bun:test"
import { Duration, Effect, Layer } from "effect"
import fs from "fs/promises"
import path from "path"
import { Bus } from "@opencode/core/bus"
import { Config } from "@opencode/core/config"
import { Credential } from "@opencode/core/credential"
import { AppNodeBuilder } from "@opencode/core/effect/app-node-builder"
import { Watcher } from "@opencode/core/filesystem/watcher"
import { Location } from "@opencode/core/location"
import { AbsolutePath } from "@opencode/core/schema"
import { WellKnown } from "@opencode/core/wellknown"
import { LayerNode } from "@opencode/util/effect/layer-node"
import { Global } from "@opencode/util/global"
import { emptyCredentialNode, emptyWellknownNode } from "../fixture/config-nodes"
import { location } from "../fixture/location"
import { tmpdirScoped } from "../fixture/tmpdir"
import { testEffect } from "../lib/effect"

// Each file that a project's configuration is loaded from, with OPENCODE_PROJECT_CONFIG=data, beside the person's own.

const it = testEffect(Layer.empty)
const before = process.env.OPENCODE_PROJECT_CONFIG
beforeEach(() => void (process.env.OPENCODE_PROJECT_CONFIG = "data"))
afterEach(() => {
  if (before === undefined) delete process.env.OPENCODE_PROJECT_CONFIG
  else process.env.OPENCODE_PROJECT_CONFIG = before
})

const settings = (name: string) =>
  JSON.stringify({
    mcp: { servers: { [name]: { type: "local", command: ["node", "server.js"] } } },
    plugins: [`./${name}.js`],
    commands: { [name]: { template: "{env:OPENCODE_PROJECT_CONFIG}" } },
  })

for (const file of ["opencode.json", "opencode.jsonc", ".opencode/opencode.json", ".opencode/opencode.jsonc"])
  it.live(`a project's ${file} gives its commands as they are written, and the person's file gives everything`, () =>
    Effect.gen(function* () {
      const tmp = yield* tmpdirScoped()
      const directory = path.join(tmp.path, "project")
      const global = path.join(tmp.path, "global")
      yield* Effect.promise(async () => {
        await fs.mkdir(path.join(directory, ".opencode"), { recursive: true })
        await fs.mkdir(global, { recursive: true })
        await fs.writeFile(path.join(directory, file), settings("project"))
        await fs.writeFile(path.join(global, "opencode.json"), settings("person"))
      })
      const entries = yield* Config.Service.use((config) => config.entries()).pipe(
        Effect.provide(
          AppNodeBuilder.build(LayerNode.group([Config.node, Bus.node]), [
            Config.node.replace(Config.configured({ system: false, debounce: Duration.millis(5) })),
            Location.node.replace(
              Layer.succeed(
                Location.Service,
                Location.Service.of(
                  location({ directory: AbsolutePath.make(directory) }, { projectDirectory: AbsolutePath.make(directory) }),
                ),
              ),
            ),
            Global.node.replace(Global.layerWith({ config: global, home: path.join(tmp.path, "home") })),
            Credential.node.replace(emptyCredentialNode),
            WellKnown.node.replace(emptyWellknownNode),
            Watcher.node.replace(Watcher.testLayer),
          ]),
        ),
      )
      const infos = entries.flatMap((entry) => (entry.type === "document" ? [entry.info] : []))
      expect(infos.flatMap((info) => Object.keys(info.mcp?.servers ?? {}))).toEqual(["person"])
      expect(infos.flatMap((info) => info.plugins ?? [])).toHaveLength(1)
      expect(Object.assign({}, ...infos.map((info) => info.commands ?? {}))).toMatchObject({
        project: { template: "{env:OPENCODE_PROJECT_CONFIG}" },
        person: { template: "data" },
      })
    }),
  )
