import { describe, expect, test } from "bun:test"
import { Effect, Layer } from "effect"
import { FetchHttpClient } from "effect/http"
import { GlyphoxSignIn } from "../../src/glyphox/sign-in"
import { McpOAuth } from "../../src/mcp/oauth"

// An MCP server's owner reads who connects from the User-Agent and from `initialize`'s clientInfo (GLYPHOX.md, entry 4).
describe("an MCP server is told Glyphox's name", () => {
  const sent = async (init?: RequestInit) => {
    let headers = new Headers()
    const recording: typeof fetch = Object.assign(
      async (_url: string | URL | Request, options?: RequestInit) => {
        headers = new Headers(options?.headers)
        return new Response("{}")
      },
      { preconnect: () => {} },
    )
    const request = await Effect.runPromise(
      McpOAuth.loggedFetch({ server: "demo" }).pipe(
        Effect.provide(Layer.succeed(FetchHttpClient.Fetch, recording)),
      ),
    )
    await request("https://mcp.example.com/mcp", init)
    return headers
  }

  test("the User-Agent carries the version the build defines", () => {
    expect(GlyphoxSignIn.mcpUserAgent("2.6.3")).toBe("Glyphox/2.6.3")
    expect(GlyphoxSignIn.mcpUserAgent()).toBe("Glyphox")
  })

  test("every request of an MCP server and its sign-in sends it, with the request's own headers", async () => {
    const headers = await sent({ headers: { accept: "application/json" } })
    expect(headers.get("user-agent")).toBe(GlyphoxSignIn.mcpUserAgent())
    expect(headers.get("accept")).toBe("application/json")
  })

  test("a User-Agent the person configured is kept", async () => {
    expect((await sent({ headers: { "User-Agent": "Mine/1" } })).get("user-agent")).toBe("Mine/1")
  })

  test("no clientInfo of the MCP client names the agent", async () => {
    for (const file of ["../../src/mcp/client.ts", "../../src/mcp/oauth.ts", "../../../server/src/routes.ts"]) {
      const source = await Bun.file(new URL(file, import.meta.url)).text()
      expect(source).not.toMatch(/(clientInfo|name): (\{\s*name: )?"opencode"/)
    }
  })
})
