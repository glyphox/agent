import { expect, test } from "bun:test"
// @ts-expect-error the package has no types for this file
import engines from "gray-matter/lib/engines.js"
import { ConfigMarkdown } from "../../src/config/markdown"

test("front matter is read as YAML or JSON", () => {
  expect(ConfigMarkdown.parse("---\ndescription: A reviewer\n---\nbody").data.description).toBe("A reviewer")
  expect(ConfigMarkdown.parse('---json\n{ "description": "A reviewer" }\n---\nbody').data.description).toBe("A reviewer")
  // The retry after a failed parse still repairs an unquoted colon.
  expect(ConfigMarkdown.parse("---\ndescription: Use it. Keywords: a, b\n---\nbody").data.description).toBe("Use it. Keywords: a, b")
})

test("a file with front matter in another language is not read, one that the parser knows included", () => {
  const others = Object.keys(engines).filter((name) => name !== "yaml" && name !== "json")
  expect(others.length).toBeGreaterThan(0)
  for (const name of others) expect(ConfigMarkdown.parseOption(`---${name}\n{}\n---\nbody`)).toBeUndefined()
  expect(ConfigMarkdown.parseOption('---toml\ndescription = "A reviewer"\n---\nbody')).toBeUndefined()
})
