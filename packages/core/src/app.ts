export * as App from "./app.js"

import { Context, Layer } from "effect"
import { makeGlobalNode } from "@opencode/util/effect/app-node"

export interface Info {
  readonly name: string
  readonly version: string
  readonly channel: string
}

export class Service extends Context.Service<Service, Info>()("@opencode/App") {}

export function make(input: Partial<Info> = {}): Info {
  return {
    name: input.name ?? "opencode",
    version: input.version ?? "unknown",
    channel: input.channel ?? "unknown",
  }
}

export function useragent(app: Info) {
  // glyphox_change start
  return `glyphox/${app.channel}/${app.version}/${app.name}`
}

// OpenCode's own service reads the User-Agent to tell which client a member runs
export function consoleUseragent(app: Info) {
  return `opencode/${app.channel}/${app.version}/${app.name}`
}

/** The User-Agent for a model provider: `opencode` and `opencode-go` are OpenCode's own service. */
export function useragentFor(app: Info, providerID: string) {
  return /^opencode(-|$)/.test(providerID) ? consoleUseragent(app) : useragent(app)
}

/** The same choice where only the address is known: a catalogue, or a request that names no provider. */
export function useragentForUrl(app: Info, url: string) {
  const host = URL.canParse(url) ? new URL(url).hostname : ""
  return host === "opencode.ai" || host.endsWith(".opencode.ai") ? consoleUseragent(app) : useragent(app)
}
// glyphox_change end

export const layer = (input?: Partial<Info>) => Layer.succeed(Service, make(input))

export const configured = (input?: Partial<Info>) =>
  makeGlobalNode({ service: Service, layer: layer(input), deps: [] })

export const node = configured()
