export * as RequestHost from "./request-host"

import { Effect } from "effect"
import { HttpMiddleware, HttpServerRequest, HttpServerResponse } from "effect/http"

/**
 * A server that listens on a loopback address is called by its address on this computer. With `localHostsOnly`, a request
 * whose Host is not a loopback name is answered with 403 before anything else reads it.
 */
const LOOPBACK_NAMES = new Set(["localhost", "127.0.0.1", "[::1]"])

/** Whether the listener's own address is a loopback one, so that only loopback names can be meant. */
export function isLoopbackListener(hostname: string | undefined) {
  const name = (hostname ?? "127.0.0.1").toLowerCase()
  return name === "localhost" || name === "::1" || name === "[::1]" || /^127(\.\d{1,3}){3}$/.test(name)
}

/** The name in a Host header, without its port: `127.0.0.1:4096`, `localhost`, `[::1]:4096`. */
export function hostName(header: string | undefined) {
  if (!header) return undefined
  const value = header.trim().toLowerCase()
  if (value.startsWith("[")) {
    const end = value.indexOf("]")
    return end === -1 ? undefined : value.slice(0, end + 1)
  }
  const colon = value.lastIndexOf(":")
  return colon === -1 ? value : value.slice(0, colon)
}

/** Whether a request to a loopback listener names something other than this computer. */
export function rejected(host: string | undefined, hostname: string | undefined) {
  if (!isLoopbackListener(hostname)) return false
  const name = hostName(host)
  if (name === undefined) return true
  return !LOOPBACK_NAMES.has(name) && !/^127(\.\d{1,3}){3}$/.test(name)
}

/** `hostname` is the listener's own; undefined leaves every request alone. */
export const middleware = (hostname: string | undefined) =>
  HttpMiddleware.make((app) =>
    Effect.gen(function* () {
      if (hostname === undefined) return yield* app
      const request = yield* HttpServerRequest.HttpServerRequest
      if (!rejected(request.headers.host, hostname)) return yield* app
      return HttpServerResponse.jsonUnsafe(
        { _tag: "ForbiddenError", message: "This server answers only requests that name a local address" },
        { status: 403 },
      )
    }),
  )
