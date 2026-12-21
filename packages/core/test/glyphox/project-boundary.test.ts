// Glyphox: the directory boundary (GLYPHOX.md, "The opened directory is the project's boundary").
import { describe, expect } from "bun:test"
import { $ } from "bun"
import fs from "fs/promises"
import path from "path"
import { Effect } from "effect"
import { AppNodeBuilder } from "@opencode/core/effect/app-node-builder"
import { LayerNode } from "@opencode/util/effect/layer-node"
import { Bus } from "@opencode/core/bus"
import { Database } from "@opencode/core/database/database"
import { Project } from "@opencode/core/project"
import { AbsolutePath } from "@opencode/core/schema"
import { initGit } from "../fixture/git"
import { tmpdirScoped } from "../fixture/tmpdir"
import { testEffect } from "../lib/effect"

const bounded = testEffect(AppNodeBuilder.build(LayerNode.group([Project.configured({ directoryBoundary: true }), Database.node, Bus.node])))
const unbounded = testEffect(AppNodeBuilder.build(LayerNode.group([Project.node, Database.node, Bus.node])))

const real = (value: string) => Effect.promise(() => fs.realpath(value)).pipe(Effect.map((v) => AbsolutePath.make(v)))

/** A repository with a folder inside it: `<tmp>` holds `.git`, `<tmp>/apps/web` is the folder a person opens. */
const repositoryWithFolder = Effect.fn(function* () {
  const tmp = yield* tmpdirScoped()
  const folder = path.join(tmp.path, "apps", "web")
  yield* Effect.promise(async () => {
    await fs.mkdir(folder, { recursive: true })
    await initGit(tmp.path)
    await $`git commit --allow-empty -m root`.cwd(tmp.path).quiet()
  })
  return { root: tmp.path, folder }
})

describe("Project.resolve with the directory boundary", () => {
  bounded.live("gives the opened folder as the project's directory, and keeps the repository's project", () =>
    Effect.gen(function* () {
      const { root, folder } = yield* repositoryWithFolder()
      const project = yield* Project.Service
      const inside = yield* project.resolve(AbsolutePath.make(folder))
      const atRoot = yield* project.resolve(AbsolutePath.make(root))
      expect(inside.directory).toBe(yield* real(folder))
      expect(inside.canonical).toBe(yield* real(root))
      expect(inside.vcs?.type).toBe("git")
      // The same repository's project: sessions and saved approvals stay the repository's.
      expect(inside.id).toBe(atRoot.id)
      expect(atRoot.directory).toBe(yield* real(root))
    }),
  )
})

describe("Project.resolve without it", () => {
  unbounded.live("gives the repository's worktree, as upstream does", () =>
    Effect.gen(function* () {
      const { root, folder } = yield* repositoryWithFolder()
      const project = yield* Project.Service
      expect((yield* project.resolve(AbsolutePath.make(folder))).directory).toBe(yield* real(root))
    }),
  )
})
