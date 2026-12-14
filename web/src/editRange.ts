import type { Node } from '@tiptap/pm/model'

type TextAnchor = { block: number; offset: number }
export type EditRange = {
  position: number
  end?: number
  startAnchor?: TextAnchor
  endAnchor?: TextAnchor
}

// Markdown parsing can discard outer spaces and empty paragraphs. Count non-empty
// text blocks and measure from their first visible character in each tab.
function visitBlocks(
  doc: Node,
  visit: (index: number, start: number, end: number, visible: number, length: number) => boolean,
) {
  let index = 0
  let done = false
  doc.descendants((node, pos) => {
    if (done) return false
    if (!node.isTextblock) return true
    const raw = node.textBetween(0, node.content.size, '', '\uFFFC')
    const text = node.type.spec.code ? raw : raw.trim()
    if (text) {
      const start = pos + 1
      done = visit(index++, start, start + node.content.size, start + raw.indexOf(text), text.length)
    }
    return false
  })
}

export function editRange(doc: Node, markdown: boolean, position: number, to: number): EditRange {
  const end = to > position ? to : undefined
  const range: EditRange = { position, end }
  if (!markdown) return range
  visitBlocks(doc, (block, start, last, visible, length) => {
    const at = (pos: number) => ({ block, offset: Math.min(length, Math.max(0, pos - visible)) })
    if (position >= start && position <= last) range.startAnchor = at(position)
    if (end && end >= start && end <= last) range.endAnchor = at(end)
    return last >= to
  })
  return range
}

export function resolveRange(doc: Node, edit: EditRange) {
  const { startAnchor, endAnchor } = edit
  let position = startAnchor ? undefined : edit.position
  let end = endAnchor ? undefined : edit.end
  if (startAnchor || endAnchor) {
    visitBlocks(doc, (block, _start, _last, visible, length) => {
      if (startAnchor?.block === block) position = visible + Math.min(startAnchor.offset, length)
      if (endAnchor?.block === block) end = visible + Math.min(endAnchor.offset, length)
      return position !== undefined && (!endAnchor || end !== undefined)
    })
  }
  if (position === undefined || position > doc.content.size) return null
  return { position, end: end && end > position && end <= doc.content.size ? end : undefined }
}
