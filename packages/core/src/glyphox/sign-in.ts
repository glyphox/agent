// Glyphox's names and wordmark for the pages and registrations a sign-in shows (GLYPHOX.md, entry 4).
//
// A sign-in from Glyphox's Assistant must never show the agent's own name: the callback page a browser lands on, and the
// client name an OAuth server shows on its consent page, say Glyphox. One module, so a later rename is one edit.

/** The product's name, as a person reads it on a sign-in page or a consent screen. */
export const name = "Glyphox"

/** The product's home page, sent as a dynamically registered client's `client_uri`. */
export const uri = "https://glyphox.com"

/**
 * The URL of Glyphox's OAuth client metadata document, or undefined while glyphox.com serves none. Undefined means an
 * MCP server is registered with dynamically, with the name above, never through opencode's document at opencode.ai.
 */
export const clientMetadataUrl: string | undefined = undefined

/** The version the build defines (packages/cli/script/build.ts); a process run from source, such as a test, has none. */
declare const OPENCODE_VERSION: string | undefined

/** The User-Agent of a request to an MCP server and to its sign-in, `Glyphox/2.6.3`: the name the server's owner reads. */
export function mcpUserAgent(version = typeof OPENCODE_VERSION === "string" ? OPENCODE_VERSION : undefined): string {
  return version ? `${name}/${version}` : name
}

/** Glyphox's mark and wordmark in opencode's 234x42 box, from the same rectangles as the browser's connect screen. */
export const wordmark = `<svg class="wordmark" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 234 42" fill="none" aria-label="Glyphox" role="img">
        <path d="M19.5 5.4h27.3v3.9h-27.3ZM54.6 5.4h11.7v3.9h-11.7ZM11.7 9.3h11.7v3.9h-11.7ZM58.5 9.3h11.7v3.9h-11.7ZM132.6 9.3h3.9v23.4h-3.9ZM179.4 9.3h3.9v3.9h-3.9ZM7.8 13.2h7.8v3.9h-7.8ZM66.3 13.2h11.7v3.9h-11.7ZM113.1 13.2h15.6v3.9h-15.6ZM140.4 13.2h3.9v15.6h-3.9ZM152.1 13.2h3.9v19.5h-3.9ZM159.9 13.2h15.6v3.9h-15.6ZM179.4 13.2h11.7v3.9h-11.7ZM198.9 13.2h15.6v3.9h-15.6ZM218.4 13.2h3.9v3.9h-3.9ZM230.1 13.2h3.9v3.9h-3.9ZM0 17.1h11.7v7.8h-11.7ZM70.2 17.1h11.7v7.8h-11.7ZM113.1 17.1h3.9v11.7h-3.9ZM159.9 17.1h3.9v11.7h-3.9ZM171.6 17.1h3.9v11.7h-3.9ZM179.4 17.1h3.9v15.6h-3.9ZM191.1 17.1h3.9v15.6h-3.9ZM198.9 17.1h3.9v11.7h-3.9ZM210.6 17.1h3.9v11.7h-3.9ZM222.3 17.1h7.8v7.8h-7.8ZM31.2 21h15.6v3.9h-15.6ZM120.9 21h7.8v3.9h-7.8ZM7.8 24.9h11.7v3.9h-11.7ZM39 24.9h7.8v7.8h-7.8ZM66.3 24.9h11.7v3.9h-11.7ZM124.8 24.9h3.9v3.9h-3.9ZM218.4 24.9h3.9v7.8h-3.9ZM230.1 24.9h3.9v7.8h-3.9ZM11.7 28.8h11.7v3.9h-11.7ZM58.5 28.8h11.7v3.9h-11.7ZM113.1 28.8h15.6v3.9h-15.6ZM159.9 28.8h15.6v3.9h-15.6ZM198.9 28.8h15.6v3.9h-15.6ZM19.5 32.7h27.3v3.9h-27.3ZM54.6 32.7h11.7v3.9h-11.7ZM78 32.7h23.4v3.9h-23.4ZM140.4 32.7h11.7v3.9h-11.7ZM159.9 32.7h3.9v3.9h-3.9Z" fill="var(--oc-icon-base)" />
        <path d="M117 21h3.9v3.9h-3.9ZM144.3 21h7.8v7.8h-7.8ZM163.8 21h7.8v7.8h-7.8ZM183.3 21h7.8v11.7h-7.8ZM202.8 21h7.8v7.8h-7.8ZM117 24.9h7.8v3.9h-7.8Z" fill="var(--oc-icon-weak)" />
      </svg>`

export * as GlyphoxSignIn from "./sign-in.js"
