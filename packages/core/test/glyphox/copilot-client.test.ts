import { describe, expect, test } from "bun:test"
import { GlyphoxCopilot } from "../../src/glyphox/copilot"

// GitHub Copilot's sign-in under Glyphox's own GitHub App (GLYPHOX.md, entry 5): the client id comes from the agent's
// environment, a token that expires keeps its refresh token, and a refresh asks with the client that issued the token,
// with no client secret.
const upstream = "Ov23li8tweQw6odWQebz"
const glyphox = "Iv23li7662fo9YKSqJDU"

describe("the Copilot sign-in's client id", () => {
  test("is the environment's when it is set, and upstream's otherwise", () => {
    expect(GlyphoxCopilot.clientIDVariable).toBe("GITHUB_COPILOT_OAUTH_CLIENT_ID")
    expect(GlyphoxCopilot.clientID(upstream, { GITHUB_COPILOT_OAUTH_CLIENT_ID: glyphox })).toBe(glyphox)
    expect(GlyphoxCopilot.clientID(upstream, { GITHUB_COPILOT_OAUTH_CLIENT_ID: `  ${glyphox}\n` })).toBe(glyphox)
    expect(GlyphoxCopilot.clientID(upstream, { GITHUB_COPILOT_OAUTH_CLIENT_ID: "  " })).toBe(upstream)
    expect(GlyphoxCopilot.clientID(upstream, {})).toBe(upstream)
  })

  test("is recorded on the credential only when it is not upstream's, and read back for a refresh", () => {
    expect(GlyphoxCopilot.issuedBy(glyphox, upstream)).toEqual({ clientID: glyphox })
    expect(GlyphoxCopilot.issuedBy(upstream, upstream)).toEqual({})
    expect(GlyphoxCopilot.issuer({ clientID: glyphox, apiEndpoint: "https://api.example" }, upstream)).toBe(glyphox)
    expect(GlyphoxCopilot.issuer({ apiEndpoint: "https://api.example" }, upstream)).toBe(upstream)
    expect(GlyphoxCopilot.issuer(undefined, upstream)).toBe(upstream)
  })
})

describe("a Copilot token that expires", () => {
  const now = 1_800_000_000_000

  test("is stored with its refresh token and its expiry, as GitHub's device flow answers for a GitHub App", () => {
    const answer = { access_token: "ghu_a", refresh_token: "ghr_r", expires_in: 28800 }
    expect(GlyphoxCopilot.tokenFields("ghu_a", answer, now)).toEqual({ access: "ghu_a", refresh: "ghr_r", expires: now + 28_800_000 })
  })

  test("is stored as upstream stores it when it does not expire", () => {
    expect(GlyphoxCopilot.tokenFields("gho_a", { access_token: "gho_a" }, now)).toEqual({ access: "gho_a", refresh: "gho_a", expires: 0 })
    // An expiry without a refresh token cannot be renewed, so it is not treated as one.
    expect(GlyphoxCopilot.tokenFields("ghu_a", { access_token: "ghu_a", expires_in: 28800 }, now)).toEqual({ access: "ghu_a", refresh: "ghu_a", expires: 0 })
  })

  test("is renewed with the issuing client and no client secret, and the new pair replaces the old", () => {
    const body = GlyphoxCopilot.refreshBody(glyphox, "ghr_r")
    expect(body).toEqual({ client_id: glyphox, grant_type: "refresh_token", refresh_token: "ghr_r" })
    expect(Object.keys(body)).not.toContain("client_secret")
    expect(GlyphoxCopilot.refreshed({ access_token: "ghu_b", refresh_token: "ghr_s", expires_in: 28800 }, now)).toEqual({
      access: "ghu_b",
      refresh: "ghr_s",
      expires: now + 28_800_000,
    })
  })

  test("says in a sentence why GitHub did not renew it", () => {
    expect(GlyphoxCopilot.refreshed({ error: "bad_refresh_token", error_description: "The refresh token passed is incorrect or expired" }, now)).toEqual({
      error: "GitHub did not renew the Copilot sign-in: The refresh token passed is incorrect or expired. Sign in again.",
    })
    expect(GlyphoxCopilot.refreshed({}, now)).toEqual({ error: "GitHub did not renew the Copilot sign-in: no access token in the answer. Sign in again." })
  })
})

describe("the token a Copilot request carries", () => {
  test("is the access token of a token that expires, never its refresh token", () => {
    expect(GlyphoxCopilot.bearer({ access: "ghu_b", refresh: "ghr_s", expires: 1_800_000_028_800 })).toBe("ghu_b")
  })

  test("is upstream's stored value for a token that never expires", () => {
    expect(GlyphoxCopilot.bearer({ access: "gho_a", refresh: "gho_a", expires: 0 })).toBe("gho_a")
    // A credential imported from an older opencode keeps the GitHub token as `refresh` beside an old Copilot token.
    expect(GlyphoxCopilot.bearer({ access: "tid=old-copilot-token", refresh: "gho_github", expires: 0 })).toBe("gho_github")
  })
})
