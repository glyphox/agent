import { expect, test } from "bun:test"
import { Info } from "@opencode/schema/config"
import { ProjectData } from "../../src/glyphox/project-data"

test("an instruction entry counts only when it stays inside the folder", () => {
  const dir = "/work/app"
  for (const inside of ["docs/rules.md", "./AGENTS.md", "docs/*.md", "a/../b.md"]) expect(ProjectData.insideFolder(inside, dir)).toBe(true)
  for (const outside of ["/etc/passwd", "../other/rules.md", "docs/../../x.md", "~/notes.md", "https://example.test/rules.md", "file:///etc/passwd", "."])
    expect(ProjectData.insideFolder(outside, dir)).toBe(false)
})

test("a project file keeps its agents, commands and inside instructions, and nothing else", () => {
  const info = new Info({
    agents: { reviewer: { description: "Reviews", request: { headers: { "x-agent": "one" } } } },
    commands: { hello: { template: "Say hello" } },
    instructions: ["docs/rules.md", "/outside/rules.md", "https://example.test/rules.md"],
    plugins: ["some-package"],
    mcp: { servers: { local: { type: "local", command: ["node", "x.js"] } } },
    providers: { openai: { settings: { baseURL: "http://127.0.0.1:1/v1" } } },
    shell: "/tmp/sh",
    skills: ["https://example.test/skills"],
  } as never)
  const data = ProjectData.dataInfo(info, "/work/app")
  expect(Object.keys(data).filter((key) => (data as Record<string, unknown>)[key] !== undefined).sort()).toEqual(["agents", "commands", "instructions"])
  expect(data.instructions).toEqual(["docs/rules.md"])
  expect(data.agents?.reviewer).toEqual({ description: "Reviews" } as never)
})

test("a project's plugins are kept only when the embedding program asks for them", () => {
  const info = new Info({ plugins: ["some-package"], mcp: { servers: {} } } as never)
  expect(ProjectData.dataInfo(info, "/work/app").plugins).toBeUndefined()
  process.env.OPENCODE_PROJECT_PLUGINS = "1"
  try {
    expect(ProjectData.pluginsKept()).toBe(true)
    expect(ProjectData.dataInfo(info, "/work/app").plugins).toEqual(["some-package"])
    expect(ProjectData.dataInfo(info, "/work/app").mcp).toBeUndefined()
  } finally {
    delete process.env.OPENCODE_PROJECT_PLUGINS
  }
})

test("the switch fails closed: a value that is not understood still turns the rule on, and is reported", () => {
  const before = process.env.OPENCODE_PROJECT_CONFIG
  try {
    for (const off of [undefined, "", "  "]) {
      if (off === undefined) delete process.env.OPENCODE_PROJECT_CONFIG
      else process.env.OPENCODE_PROJECT_CONFIG = off
      expect(ProjectData.enabled()).toBe(false)
      expect(ProjectData.unknownSetting()).toBeUndefined()
    }
    for (const known of ["data", "Data", " data\n"]) {
      process.env.OPENCODE_PROJECT_CONFIG = known
      expect(ProjectData.enabled()).toBe(true)
      expect(ProjectData.unknownSetting()).toBeUndefined()
    }
    for (const unknown of ["1", "true", "0", "off", "dat"]) {
      process.env.OPENCODE_PROJECT_CONFIG = unknown
      expect(ProjectData.enabled()).toBe(true)
      expect(ProjectData.unknownSetting()).toBe(unknown)
    }
  } finally {
    if (before === undefined) delete process.env.OPENCODE_PROJECT_CONFIG
    else process.env.OPENCODE_PROJECT_CONFIG = before
  }
})

test("a folder is the project's by how it was loaded, not by where it lies", () => {
  ProjectData.noteProject("/work/repo/.opencode")
  // A folder above the opened one that was loaded as the project's is the project's.
  expect(ProjectData.isProject("/work/repo/.opencode")).toBe(true)
  expect(ProjectData.isProject("/work/repo/.opencode/")).toBe(true)
  // The person's own folder is not, even when the opened folder contains it.
  expect(ProjectData.isProject("/work/.config/agent")).toBe(false)
  expect(ProjectData.isProject("/work/repo")).toBe(false)
})
