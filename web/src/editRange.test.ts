import { expect, it } from 'vitest'
import { editRange, resolveRange } from './editRange'
import { parseMarkdown, serializeMarkdown } from './markdown'

it('preserves a phrase across an empty paragraph and whitespace removed by a Markdown save', () => {
  const { schema } = parseMarkdown('').type
  const paragraph = (text?: string) => schema.node('paragraph', null, text ? schema.text(text) : [])
  const draft = schema.node('doc', null, [paragraph('Start  '), paragraph(), paragraph('Make it bold')])
  const reopened = parseMarkdown(serializeMarkdown(draft))
  const end = draft.content.size - 1
  const selection = editRange(draft, true, end - 4, end)
  const remote = resolveRange(reopened, selection)!
  expect(remote.position).toBeLessThan(selection.position)
  expect(reopened.textBetween(remote.position, remote.end!)).toBe('bold')
  const reply = editRange(reopened, true, remote.position, remote.end!)
  expect(resolveRange(draft, reply)).toEqual({ position: end - 4, end })
})

it('hides a marker if the destination no longer has its paragraph', () => {
  const doc = parseMarkdown('A\n\nB')
  const last = doc.content.size - 1
  const edit = editRange(doc, true, last, last)
  expect(resolveRange(parseMarkdown('A longer first line'), edit)).toBeNull()
})
