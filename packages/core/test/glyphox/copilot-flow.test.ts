import { afterEach, describe, expect, test } from "bun:test"
import { Effect } from "effect"
import { App } from "../../src/app"
import { Credential } from "../../src/credential"
import { copilotOAuth, copilotToken } from "../../src/plugin/provider/github-copilot"

// GitHub Copilot's device sign-in and its renewal, end to end through the plugin's own method, against a stand-in for
// GitHub (GLYPHOX.md, entry 5). The stand-in answers as GitHub answers a GitHub App whose user tokens expire. This is
// the flow that found the first build sending the refresh token to Copilot as its bearer.
const glyphox = "Iv23li7662fo9YKSqJDU"
const realFetch = globalThis.fetch
type Seen = { url: string; body: Record<string, unknown>; auth?: string }

function standIn(answers: { token: Record<string, unknown>; renewed?: Record<string, unknown> }) {
  const seen: Seen[] = []
  globalThis.fetch = (async (input: string | URL | Request, init?: RequestInit) => {
    const url = String(input instanceof Request ? input.url : input)
    const body = typeof init?.body === "string" ? (JSON.parse(init.body) as Record<string, unknown>) : {}
    const headers = new Headers(init?.headers)
    seen.push({ url, body, ...(headers.get("authorization") ? { auth: headers.get("authorization")! } : {}) })
    const json = (value: unknown) => new Response(JSON.stringify(value), { headers: { "content-type": "application/json" } })
    if (url.endsWith("/login/device/code"))
      return json({ device_code: "dc1", user_code: "ABCD-1234", verification_uri: "https://github.com/login/device", interval: 0, expires_in: 900 })
    if (url.endsWith("/login/oauth/access_token")) return json(body.grant_type === "refresh_token" ? answers.renewed ?? {} : answers.token)
    if (url.endsWith("/copilot_internal/user")) return json({ chat_enabled: true })
    return new Response("{}", { status: 404 })
  }) as typeof fetch
  return seen
}

afterEach(() => {
  globalThis.fetch = realFetch
  delete process.env.GITHUB_COPILOT_OAUTH_CLIENT_ID
})

const signIn = () =>
  Effect.runPromise(
    Effect.scoped(
      Effect.gen(function* () {
        const started = yield* copilotOAuth(App.make()).authorize({ deploymentType: "github.com" })
        return { started, credential: (yield* started.callback) as Credential.OAuth }
      }),
    ),
  )

describe("GitHub Copilot's device sign-in under Glyphox's GitHub App", () => {
  test("asks with the environment's client id, keeps an expiring token's refresh token, and sends the access token", async () => {
    process.env.GITHUB_COPILOT_OAUTH_CLIENT_ID = glyphox
    const seen = standIn({
      token: { access_token: "ghu_first", refresh_token: "ghr_first", expires_in: 28800, token_type: "bearer", scope: "" },
    })
    const { started, credential } = await signIn()
    expect(started.instructions).toBe("Enter code: ABCD-1234")
    expect(seen.filter((s) => s.url.startsWith("https://github.com/login/")).map((s) => s.body.client_id)).toEqual([glyphox, glyphox])
    expect(credential).toMatchObject({ access: "ghu_first", refresh: "ghr_first", metadata: { clientID: glyphox } })
    expect(credential.expires).toBeGreaterThan(Date.now() + 28_000_000)
    // The request to Copilot carries the access token, never the refresh token.
    expect(copilotToken(credential)).toBe("ghu_first")
  })

  test("renews the token with the issuing client and no client secret, and the next request carries the new token", async () => {
    process.env.GITHUB_COPILOT_OAUTH_CLIENT_ID = glyphox
    const seen = standIn({
      token: { access_token: "ghu_first", refresh_token: "ghr_first", expires_in: 60 },
      renewed: { access_token: "ghu_renewed", refresh_token: "ghr_renewed", expires_in: 28800 },
    })
    const { credential } = await signIn()
    // A later window with no variable set still renews with the client that issued the token.
    delete process.env.GITHUB_COPILOT_OAUTH_CLIENT_ID
    const renewed = await Effect.runPromise(copilotOAuth(App.make()).refresh!(credential))
    const refresh = seen.find((s) => s.body.grant_type === "refresh_token")
    expect(refresh?.url).toBe("https://github.com/login/oauth/access_token")
    expect(refresh?.body).toEqual({ client_id: glyphox, grant_type: "refresh_token", refresh_token: "ghr_first" })
    expect(renewed).toMatchObject({ access: "ghu_renewed", refresh: "ghr_renewed", metadata: { clientID: glyphox } })
    expect(copilotToken(renewed)).toBe("ghu_renewed")
  })

  test("fails a renewal GitHub refuses with its own words", async () => {
    process.env.GITHUB_COPILOT_OAUTH_CLIENT_ID = glyphox
    standIn({
      token: { access_token: "ghu_first", refresh_token: "ghr_first", expires_in: 60 },
      renewed: { error: "bad_refresh_token", error_description: "The refresh token passed is incorrect or expired" },
    })
    const { credential } = await signIn()
    const failed = await Effect.runPromise(Effect.flip(copilotOAuth(App.make()).refresh!(credential)))
    expect(String(failed)).toContain("GitHub did not renew the Copilot sign-in: The refresh token passed is incorrect or expired. Sign in again.")
  })

  test("keeps upstream's sign-in unchanged when no client is named and the token does not expire", async () => {
    const seen = standIn({ token: { access_token: "gho_plain", token_type: "bearer", scope: "read:user" } })
    const { credential } = await signIn()
    expect(seen[0]?.body.client_id).toBe("Ov23li8tweQw6odWQebz")
    expect(credential).toMatchObject({ access: "gho_plain", refresh: "gho_plain", expires: 0 })
    expect(credential.metadata).toBeUndefined()
    expect(copilotToken(credential)).toBe("gho_plain")
  })
})
