import { afterEach, expect, test } from "bun:test"
import { ProjectHeader } from "../../src/glyphox/project-header"

afterEach(() => {
  delete process.env.OPENCODE_PROJECT_HEADER
})

test("unset, every provider receives the project's identifier, as before", () => {
  for (const id of ["opencode", "opencode-go", "openai", "my-gateway"]) expect(ProjectHeader.sent(id)).toBe(true)
})

test("any value but an empty one keeps it to OpenCode's own providers, and one that is not known is reported", () => {
  for (const [value, unknown] of [["Own", undefined], [" own\n", undefined], ["1", "1"]] as const) {
    process.env.OPENCODE_PROJECT_HEADER = value
    expect(ProjectHeader.sent("openai")).toBe(false)
    expect(ProjectHeader.sent("opencode")).toBe(true)
    expect(ProjectHeader.unknownSetting()).toBe(unknown)
  }
  process.env.OPENCODE_PROJECT_HEADER = " "
  expect(ProjectHeader.sent("openai")).toBe(true)
  expect(ProjectHeader.unknownSetting()).toBeUndefined()
})

test("with the option, only OpenCode's own providers receive it", () => {
  process.env.OPENCODE_PROJECT_HEADER = "own"
  expect(ProjectHeader.sent("opencode")).toBe(true)
  expect(ProjectHeader.sent("opencode-go")).toBe(true)
  for (const id of ["openai", "anthropic", "amazon-bedrock", "my-gateway", "notopencode", "opencodex"]) expect(ProjectHeader.sent(id)).toBe(false)
})
