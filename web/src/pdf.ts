import type { Node } from '@tiptap/pm/model'
import pdfMake from 'pdfmake/build/pdfmake'
import fonts from 'pdfmake/build/vfs_fonts'
import type { Content, ContentText, TDocumentDefinitions } from 'pdfmake/interfaces'

pdfMake.addVirtualFileSystem(fonts)
pdfMake.setUrlAccessPolicy(() => false)

function inline(node: Node): ContentText {
  if (node.type.name === 'hardBreak') return { text: '\n' }
  if (node.type.name === 'image') return { text: node.attrs.alt || 'Image', italics: true }
  const marks = new Set(node.marks.map((mark) => mark.type.name))
  const decoration: ('underline' | 'lineThrough')[] = []
  if (marks.has('underline') || marks.has('link')) decoration.push('underline')
  if (marks.has('strike')) decoration.push('lineThrough')
  return {
    text: node.text ?? '',
    bold: marks.has('bold') || undefined,
    italics: marks.has('italic') || undefined,
    decoration: decoration.length ? decoration : undefined,
    color: marks.has('link') ? '#2546a3' : undefined,
    background: marks.has('code') ? '#eef2fa' : undefined,
  }
}

function block(node: Node): Content {
  const children = node.content.content
  switch (node.type.name) {
    case 'bulletList':
      return { ul: children.map(block), margin: [6, 2, 0, 6] }
    case 'orderedList':
      return { ol: children.map(block), start: node.attrs.start ?? 1, margin: [6, 2, 0, 6] }
    case 'listItem':
      return { stack: children.map(block) }
    case 'blockquote':
      return { stack: children.map(block), italics: true, color: '#44546d', margin: [16, 4, 8, 6] }
    case 'horizontalRule':
      return {
        canvas: [{ type: 'line', x1: 0, x2: 280, y1: 0, y2: 0, lineWidth: 1, lineColor: '#b8c2d6' }],
        margin: [0, 8, 0, 12],
      }
    case 'codeBlock':
      return { text: node.textContent, background: '#eef2fa', fontSize: 10, margin: [8, 4, 0, 8] }
    case 'heading':
      return {
        text: children.map(inline),
        bold: true,
        color: '#18243c',
        fontSize: [20, 16, 14, 13, 12, 11][node.attrs.level - 1],
        margin: [0, 12, 0, 6],
      }
    default:
      return { text: children.length ? children.map(inline) : ' ', margin: [0, 0, 0, 7] }
  }
}

// Render the same immutable editor snapshot as the other downloads. No editor DOM,
// private collaboration state or external image requests enter the exported file.
export function pdfFile(title: string, body: Node) {
  const definition: TDocumentDefinitions = {
    info: { title, creator: 'Ajaia Docs' },
    pageSize: 'A4',
    pageMargins: [58, 56, 58, 60],
    defaultStyle: { font: 'Roboto', fontSize: 11.5, color: '#25334a', lineHeight: 1.35 },
    content: [
      { text: title, bold: true, fontSize: 25, color: '#18243c', margin: [0, 0, 0, 14] },
      ...body.content.content.map(block),
    ],
    footer: (page, pages) => ({
      text: page + ' / ' + pages,
      alignment: 'right',
      margin: [58, 20, 58, 0],
      color: '#65708a',
      fontSize: 9,
    }),
  }
  return pdfMake.createPdf(definition).getBlob()
}
