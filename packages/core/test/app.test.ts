import { expect, test } from "bun:test"
import { App } from "@opencode/core/app"

test("formats app metadata as a user agent", () => {
  expect(App.useragent(App.make({ name: "sdk", version: "1.2.3", channel: "beta" }))).toBe("glyphox/beta/1.2.3/sdk") // glyphox_change
  expect(App.consoleUseragent(App.make({ name: "sdk", version: "1.2.3", channel: "beta" }))).toBe("opencode/beta/1.2.3/sdk") // glyphox_change
  // glyphox_change start - OpenCode's own service is told opencode's name, and nobody else is
  const app = App.make({ name: "sdk", version: "1.2.3", channel: "beta" })
  for (const id of ["opencode", "opencode-go"]) expect(App.useragentFor(app, id)).toStartWith("opencode/")
  for (const id of ["openai", "opencodex", "my-opencode"]) expect(App.useragentFor(app, id)).toStartWith("glyphox/")
  for (const url of ["https://models.opencode.ai/x", "https://opencode.ai/zen/v1"]) expect(App.useragentForUrl(app, url)).toStartWith("opencode/")
  for (const url of ["https://api.openai.com/v1", "https://opencode.ai.example/", "https://notopencode.ai/", "x"]) expect(App.useragentForUrl(app, url)).toStartWith("glyphox/")
  // glyphox_change end
})
