// GitHub Copilot's sign-in under Glyphox's own GitHub App (GLYPHOX.md, entry 5).
//
// GitHub's device page names the app that asks. opencode's sign-in uses its makers' OAuth app, so the page reads
// "Authorize OpenCode". Glyphox sets the client id of its own GitHub App, "Glyphox Assistant", in the agent's
// environment, and the device flow asks with it. Unset, the client id is upstream's and nothing else changes.
//
// A GitHub App's user tokens can expire: the access token after eight hours, the refresh token after six months. A
// device-flow token refreshes without a client secret (GitHub's docs, "Refreshing user access tokens"), so a desktop
// program can keep the sign-in alive. Upstream stores the access token as never expiring, which its OAuth app's tokens
// do; a token that expires is stored with its refresh token and its expiry, and refreshed with the client that issued
// it. A token that does not expire is stored exactly as upstream stores it.

/** The environment variable that names the Copilot sign-in's client id. Read when a sign-in starts. */
export const clientIDVariable = "GITHUB_COPILOT_OAUTH_CLIENT_ID"

/** The client id a sign-in asks with: the environment's, else upstream's. */
export function clientID(fallback: string, env: Readonly<Record<string, string | undefined>> = process.env): string {
  const value = env[clientIDVariable]?.trim()
  return value ? value : fallback
}

/** The fields of GitHub's token answer this file reads; every other field is ignored. */
export interface TokenAnswer {
  readonly access_token?: string
  readonly refresh_token?: string
  readonly expires_in?: number
  readonly error?: string
  readonly error_description?: string
}

/**
 * The credential's token fields from GitHub's answer. A token without `expires_in` never expires (expires 0) and is its
 * own refresh value, as upstream stores it; one with `expires_in` keeps its refresh token and its expiry.
 */
export function tokenFields(access: string, answer: TokenAnswer, now: number) {
  const expiring = typeof answer.expires_in === "number" && answer.expires_in > 0 && !!answer.refresh_token
  return expiring
    ? { access, refresh: answer.refresh_token!, expires: now + answer.expires_in! * 1000 }
    : { access, refresh: access, expires: 0 }
}

/** The metadata that records which client issued a token, so a refresh asks with the same one. Empty for upstream's. */
export function issuedBy(client: string, fallback: string): { clientID?: string } {
  return client === fallback ? {} : { clientID: client }
}

/** The client a stored credential was issued to: its recorded one, else upstream's. */
export function issuer(metadata: Readonly<Record<string, unknown>> | undefined, fallback: string): string {
  return typeof metadata?.clientID === "string" && metadata.clientID ? metadata.clientID : fallback
}

/** The refresh request's body: GitHub's documented form for a device-flow token, with no client secret. */
export function refreshBody(client: string, refresh: string) {
  return { client_id: client, grant_type: "refresh_token", refresh_token: refresh }
}

/** GitHub's answer to a refresh, as the new credential's token fields, or the sentence that says why it failed. */
export function refreshed(answer: TokenAnswer, now: number): { access: string; refresh: string; expires: number } | { error: string } {
  if (!answer.access_token) {
    const reason = answer.error_description ?? answer.error ?? "no access token in the answer"
    return { error: `GitHub did not renew the Copilot sign-in: ${reason}. Sign in again.` }
  }
  return tokenFields(answer.access_token, answer, now)
}

/**
 * The GitHub token a Copilot request carries. Upstream keeps it as `refresh`, which for a token that never expires is
 * the access token itself (and, for a credential imported from an older opencode, the GitHub token beside an old
 * Copilot one). A token that expires is the current `access`; its `refresh` is the refresh token, never sent to Copilot.
 */
export function bearer(value: { readonly access: string; readonly refresh: string; readonly expires: number }): string {
  return value.expires === 0 ? value.refresh : value.access
}

export * as GlyphoxCopilot from "./copilot.js"
