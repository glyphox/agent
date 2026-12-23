import { expect, test } from "bun:test"
import { Effect } from "effect"
import { HttpServerRequest, HttpServerResponse } from "effect/http"
import { RequestHost } from "../../src/glyphox/request-host"

test("a loopback listener answers only loopback names", () => {
  for (const host of ["127.0.0.1:4096", "127.0.0.1", "localhost:4096", "LOCALHOST:4096", "[::1]:4096", "[::1]", "127.0.0.2:80"])
    expect(RequestHost.rejected(host, "127.0.0.1")).toBe(false)
  for (const host of ["other.example", "other.example:4096", "127.0.0.1.other.example:4096", "localhost.other.example", "localhost.",  "[::2]:4096", "[::1", ""])
    expect(RequestHost.rejected(host, "127.0.0.1")).toBe(true)
  expect(RequestHost.rejected(undefined, "127.0.0.1")).toBe(true)
  expect(RequestHost.rejected("other.example", "localhost")).toBe(true)
  expect(RequestHost.rejected("other.example", "::1")).toBe(true)
  expect(RequestHost.rejected("other.example", undefined)).toBe(true)
})

test("a listener on another address is left alone, because its callers name it in many ways", () => {
  expect(RequestHost.rejected("my-laptop.local:4096", "0.0.0.0")).toBe(false)
  expect(RequestHost.rejected("192.168.1.10:4096", "192.168.1.10")).toBe(false)
  expect(RequestHost.isLoopbackListener("0.0.0.0")).toBe(false)
  expect(RequestHost.isLoopbackListener("127.0.0.1")).toBe(true)
})

test("the name is read without its port", () => {
  expect(RequestHost.hostName("Example.COM:8080")).toBe("example.com")
  expect(RequestHost.hostName("[::1]:8080")).toBe("[::1]")
  expect(RequestHost.hostName("localhost")).toBe("localhost")
  expect(RequestHost.hostName(undefined)).toBeUndefined()
})

test("a request that names another host is answered with 403 before the application reads it", async () => {
  let reached = 0
  const app = Effect.sync(() => (reached++, HttpServerResponse.text("ok")))
  const ask = (listener: string | undefined, host: string) =>
    Effect.runPromise(
      RequestHost.middleware(listener)(app).pipe(
        Effect.provideService(
          HttpServerRequest.HttpServerRequest,
          HttpServerRequest.fromWeb(new Request("http://127.0.0.1:4096/api/info", { headers: { host } })),
        ),
        Effect.map((response) => response.status),
      ),
    )
  expect(await ask("127.0.0.1", "other.example:4096")).toBe(403)
  expect(reached).toBe(0)
  expect(await ask("127.0.0.1", "127.0.0.1:4096")).toBe(200)
  // Without the option the listener's name is not given, and every request goes on.
  expect(await ask(undefined, "other.example:4096")).toBe(200)
  expect(reached).toBe(2)
})
