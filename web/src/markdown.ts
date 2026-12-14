import { getSchema, Node } from '@tiptap/react'
import type { Node as ProseMirrorNode } from '@tiptap/pm/model'
import StarterKit from '@tiptap/starter-kit'
import MarkdownIt from 'markdown-it'
import {
  MarkdownParser,
  MarkdownSerializer,
  defaultMarkdownParser,
  defaultMarkdownSerializer,
  schema as commonmark,
} from 'prosemirror-markdown'

// Preserve image references without loading remote resources in a shared document.
const imageLabel = Node.create({
  name: 'image',
  inline: true,
  group: 'inline',
  atom: true,
  addAttributes() {
    return { src: { default: '' }, alt: { default: '' }, title: { default: null } }
  },
  renderHTML({ node }) {
    return ['span', { class: 'image-label' }, 'Image: ' + (node.attrs.alt || 'Untitled')]
  },
})

export const markdownExtensions = [
  StarterKit.configure({
    trailingNode: false,
    link: { openOnClick: false, autolink: false, linkOnPaste: false },
  }),
  imageLabel,
]

const tokenizer = MarkdownIt('commonmark', { html: false }).enable('strikethrough')
// Underline has no CommonMark syntax. Recognize only these two literal tags.
tokenizer.inline.ruler.before('text', 'underline', (state, silent) => {
  const close = state.src.startsWith('</u>', state.pos)
  if (!close && !state.src.startsWith('<u>', state.pos)) return false
  if (!silent) state.push(close ? 'underline_close' : 'underline_open', 'u', close ? -1 : 1)
  state.pos += close ? 4 : 3
  return true
})

const parser = new MarkdownParser(getSchema(markdownExtensions), tokenizer, {
  ...defaultMarkdownParser.tokens,
  list_item: { block: 'listItem' },
  bullet_list: { block: 'bulletList' },
  ordered_list: {
    block: 'orderedList',
    getAttrs: (token) => ({ start: Number(token.attrGet('start') ?? 1) }),
  },
  code_block: { block: 'codeBlock' },
  fence: {
    block: 'codeBlock',
    getAttrs: (token) => ({ language: token.info.trim().split(/\s+/)[0] || null }),
  },
  hr: { node: 'horizontalRule' },
  hardbreak: { node: 'hardBreak' },
  em: { mark: 'italic' },
  strong: { mark: 'bold' },
  s: { mark: 'strike' },
  underline: { mark: 'underline' },
})

// Adapt Tiptap's names and attributes to the CommonMark serializer.
const { nodes, marks } = defaultMarkdownSerializer
const serializer = new MarkdownSerializer(
  {
    ...nodes,
    listItem: nodes.list_item,
    bulletList: (state, node) => state.renderList(node, '  ', () => '- '),
    orderedList: (state, node, parent, index) =>
      nodes.ordered_list(
        state,
        commonmark.nodes.ordered_list.create({ order: node.attrs.start }, node.content),
        parent,
        index,
      ),
    horizontalRule: nodes.horizontal_rule,
    // Buffer breaks with the inline text. Writing a delimiter immediately would
    // repeat the enclosing quote or list prefix before the first line.
    hardBreak: (state, _node, parent, index) => {
      if (index + 1 < parent.childCount) state.text('\\\n', false)
    },
    codeBlock: (state, node, parent, index) =>
      nodes.code_block(
        state,
        commonmark.nodes.code_block.create({ params: node.attrs.language }, node.content),
        parent,
        index,
      ),
  },
  {
    ...marks,
    bold: marks.strong,
    italic: marks.em,
    underline: { open: '<u>', close: '</u>', mixable: true },
    strike: { open: '~~', close: '~~', mixable: true, expelEnclosingWhitespace: true },
  },
  { hardBreakNodeName: 'hardBreak', escapeExtraCharacters: /[<&~]/g },
)

export function parseMarkdown(text: string) {
  return parser.parse(text)
}

export function serializeMarkdown(doc: ProseMirrorNode) {
  return serializer.serialize(doc, { tightLists: true })
}

export function downloadMarkdown(title: string, source: string) {
  const file = new Blob([source], { type: 'text/markdown;charset=utf-8' })
  const link = document.createElement('a')
  link.href = URL.createObjectURL(file)
  link.download =
    (title.trim() || 'Untitled document').replace(/[\\/:*?"<>|]/g, '_').replace(/\.md$/i, '') + '.md'
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 1000)
}
