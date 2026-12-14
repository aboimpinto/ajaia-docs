import { expect, it } from 'vitest'
import { parseMarkdown, serializeMarkdown } from './markdown'

it.each([
  ['mixed formatting', '***Strong emphasis*** with <u>**underline**</u> and ~~strike~~'],
  ['nested lists', '4. Tickets\n   - Book **seats**\n   - Check times\n5. Travel'],
  ['hard break and quote', '> One  \n> Two\n\n---\n\n#### Four'],
  ['code', 'Use `<u>` and `a ~ b`\n\n```ts\nconst answer = 42\n```'],
  ['links and images', '[Read](https://example.com) ![Map](https://example.com/map.jpg)'],
  ['literal HTML', '<div>Hi</div> &amp; <script>hello()</script>'],
  ['empty draft', ''],
])('preserves %s through a Markdown save', (_, input) => {
  const original = parseMarkdown(input)
  const source = serializeMarkdown(original)
  expect(parseMarkdown(source).toJSON()).toEqual(original.toJSON())
})
