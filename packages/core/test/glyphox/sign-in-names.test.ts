import { describe, expect, test } from "bun:test"
import { OauthCallbackPage } from "../../src/oauth/page"
import { GlyphoxSignIn } from "../../src/glyphox/sign-in"

// A sign-in from Glyphox's Assistant never shows the agent's own name (GLYPHOX.md, entry 4): every state of the
// callback page a browser lands on after a sign-in says Glyphox, in its text, its title, its script and its wordmark.
describe("the sign-in callback page names Glyphox", () => {
  const pages = {
    success: OauthCallbackPage.success({ provider: "Snowflake" }),
    successUnnamed: OauthCallbackPage.success(),
    error: OauthCallbackPage.error("The code expired.", { provider: "Snowflake" }),
    errorUnnamed: OauthCallbackPage.error("The code expired."),
    cancelled: OauthCallbackPage.cancelled({ provider: "Snowflake" }),
    cancelledUnnamed: OauthCallbackPage.cancelled(),
    bootstrap: OauthCallbackPage.bootstrap({ provider: "Snowflake", tokenPath: "/token" }),
  }

  test.each(Object.entries(pages))("%s never names OpenCode", (_name, html) => {
    expect(html).not.toMatch(/opencode/i)
    expect(html).toContain("· Glyphox</title>")
    expect(html).toContain('aria-label="Glyphox"')
  })

  test("each state says what happened in Glyphox's name", () => {
    expect(pages.success).toContain("Glyphox is now connected to Snowflake.")
    expect(pages.successUnnamed).toContain("Glyphox is now authorized.")
    expect(pages.error).toContain("Glyphox couldn't finish connecting to Snowflake.")
    expect(pages.error).toContain("Close this window and try again from Glyphox.")
    expect(pages.errorUnnamed).toContain("Glyphox couldn't complete authorization.")
    expect(pages.cancelled).toContain("You didn't connect Glyphox to Snowflake.")
    expect(pages.cancelledUnnamed).toContain("Glyphox wasn't connected.")
    // The page that finishes a sign-in in the browser writes its own result.
    expect(pages.bootstrap).toContain('"Glyphox is now connected to "+PROVIDER+"."')
    expect(pages.bootstrap).toContain('"Glyphox couldn\'t finish connecting to "+PROVIDER+"."')
  })

  test("the name a client registers under is Glyphox's, and no metadata document of opencode's is used", () => {
    expect(GlyphoxSignIn.name).toBe("Glyphox")
    expect(GlyphoxSignIn.uri).toBe("https://glyphox.com")
    expect(GlyphoxSignIn.clientMetadataUrl).toBeUndefined()
  })
})
