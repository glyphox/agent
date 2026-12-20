// Glyphox's logo on the start screen (GLYPHOX.md, "Glyphox Agent"): the product's mark, the G in the theme's text
// colour and the `>` and `_` in Glyphox's orange (#F0522D, packages/vscode/media/icon-tile.svg in glyphox/platform), and
// the word "glyphox" in the block letters of opencode's own logo. It replaces component/logo.tsx where the start screen
// and the stats view import it; that file stays upstream's.
import { RGBA, TextAttributes } from "@opentui/core"
import { For, type JSX } from "solid-js"
import { useTerminalDimensions } from "../util/terminal-dimensions"
import { useTheme } from "../context/theme"
import { tint } from "../theme/color"

const ORANGE = RGBA.fromHex("#F0522D")

/** The mark, drawn from the icon's three strokes in half blocks: G, then `>` and `_`. */
const mark = {
  g: ["   ▄▄█▀▀▀▀▀▀ ", "▄▄█▀         ", "▀▀█▄▄   ▀▀██ ", "   ▀▀█▄▄▄▄██ "],
  prompt: [" ▀██▄        ", "    ▀██▄     ", "    ▄██▀     ", " ▄██▀  ▄▄▄▄▄▄"],
}

/** "glyphox" in opencode's logo letters: `_` is a shadow cell, `^` a half block on shadow, `~` a shadow half block. */
const word = [
  "     ▄           ▄             ",
  "█▀▀▀ █ █  █ █▀▀█ █▀▀▄ █▀▀█ ▀▄▄▀",
  "█_^█ █ █__█ █__█ █__█ █__█ ▄▀▀▄",
  "▀▀▀▀ ▀ ▄▄▄▀ █▀▀▀ ▀~~▀ ▀▀▀▀ ▀  ▀",
]

const MARK_WIDTH = mark.g[0].length + mark.prompt[0].length
const FULL_WIDTH = MARK_WIDTH + 3 + word[0].length

export function Logo() {
  const theme = useTheme()
  const dimensions = useTerminalDimensions()

  const renderLine = (line: string, fg: RGBA, bold: boolean): JSX.Element[] => {
    const shadow = tint(theme.background.base, fg, 0.25)
    const attrs = bold ? TextAttributes.BOLD : undefined
    return Array.from(line).map((char) => {
      if (char === "_")
        return (
          <text fg={fg} bg={shadow} attributes={attrs} selectable={false}>
            {" "}
          </text>
        )
      if (char === "^")
        return (
          <text fg={fg} bg={shadow} attributes={attrs} selectable={false}>
            ▀
          </text>
        )
      if (char === "~")
        return (
          <text fg={shadow} attributes={attrs} selectable={false}>
            ▀
          </text>
        )
      return (
        <text fg={fg} attributes={attrs} selectable={false}>
          {char}
        </text>
      )
    })
  }

  return (
    <box>
      {dimensions().height < 12 || dimensions().width < MARK_WIDTH + 2 ? null : (
        <For each={mark.g}>
          {(line, index) => (
            <box flexDirection="row" gap={3}>
              <box flexDirection="row">
                {renderLine(line, theme.text.base, true)}
                {renderLine(mark.prompt[index()], ORANGE, true)}
              </box>
              {dimensions().width < FULL_WIDTH + 2 ? null : (
                <box flexDirection="row">{renderLine(word[index()], theme.text.base, true)}</box>
              )}
            </box>
          )}
        </For>
      )}
    </box>
  )
}
