import { expect, test } from "bun:test"
import path from "path"
import { folderName } from "../../src/glyphox/folder-name.js"

test("the folder is named glyphox unless the embedding program names another", () => {
  expect(folderName(undefined)).toBe("glyphox")
  expect(folderName("opencode")).toBe("opencode")
})

test("a path is no name", () => {
  for (const given of ["", ".", "..", "../x", "a/b", "a\\b", "/etc", ".hidden", "C:"]) expect(folderName(given)).toBe("glyphox")
})

test("the paths of the agent end with the name", async () => {
  const paths = async (name: string | undefined) => {
    const { OPENCODE_FOLDER_NAME: _, ...env } = process.env
    const child = Bun.spawn(
      [process.execPath, "-e", 'const { Path } = await import("./src/global.ts"); console.log(JSON.stringify(Path))'],
      { cwd: path.join(import.meta.dir, "../.."), env: { ...env, ...(name === undefined ? {} : { OPENCODE_FOLDER_NAME: name }) } },
    )
    const found = JSON.parse(await new Response(child.stdout).text()) as Record<string, string>
    return ["data", "config", "cache", "state", "tmp"].map((key) => path.basename(found[key]))
  }
  expect(await paths(undefined)).toEqual(Array(5).fill("glyphox"))
  expect(await paths("opencode")).toEqual(Array(5).fill("opencode"))
  expect(await paths("opencode\n")).toEqual(Array(5).fill("glyphox"))
})
