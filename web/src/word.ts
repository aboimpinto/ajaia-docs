import type { Node as EditorNode } from '@tiptap/pm/model'
import {
  Document,
  HeadingLevel,
  LevelFormat,
  Packer,
  Paragraph,
  TextRun,
  UnderlineType,
  type IParagraphOptions,
} from 'docx'

const headings = [HeadingLevel.HEADING_1, HeadingLevel.HEADING_2, HeadingLevel.HEADING_3]

function textRun(node: EditorNode) {
  if (node.type.name === 'hardBreak') return new TextRun({ break: 1 })
  const marks = new Set(node.marks.map((mark) => mark.type.name))
  return new TextRun({
    text: node.text ?? '',
    bold: marks.has('bold') || undefined,
    italics: marks.has('italic') || undefined,
    strike: marks.has('strike') || undefined,
    underline: marks.has('underline') ? { type: UnderlineType.SINGLE } : undefined,
  })
}

// Build a new Word package from the current editor snapshot. The upload itself
// is discarded, so an export cannot contain stale text or embedded attachments.
export function wordFile(title: string, document: EditorNode) {
  const paragraphs: Paragraph[] = []
  let sequence = 0
  function visit(node: EditorNode, depth = 0, options: IParagraphOptions = {}) {
    switch (node.type.name) {
      case 'orderedList':
      case 'bulletList': {
        const level = Math.min(depth, 8)
        const marker =
          node.type.name === 'bulletList'
            ? { bullet: { level } }
            : { numbering: { reference: 'steps', level, instance: ++sequence } }
        node.forEach((item) =>
          item.forEach((child, _, index) => visit(child, depth + 1, index === 0 ? marker : {})),
        )
        break
      }
      case 'blockquote':
        node.forEach((child) => visit(child, depth, { style: 'Quote' }))
        break
      case 'heading':
      case 'paragraph':
        paragraphs.push(
          new Paragraph({
            ...options,
            heading: node.type.name === 'heading' ? headings[node.attrs.level - 1] : undefined,
            children: node.content.content.map(textRun),
          }),
        )
        break
    }
  }
  document.forEach((child) => visit(child))
  const word = new Document({
    title,
    creator: 'Ajaia Docs',
    styles: {
      default: {
        document: {
          run: { font: 'Calibri', size: 22 },
          paragraph: { spacing: { after: 120, line: 264 } },
        },
      },
      paragraphStyles: [
        {
          id: 'Quote',
          name: 'Quote',
          basedOn: 'Normal',
          paragraph: { indent: { left: 540 } },
          run: { italics: true },
        },
      ],
    },
    numbering: {
      config: [
        {
          reference: 'steps',
          levels: Array.from({ length: 9 }, (_, level) => ({
            level,
            format: LevelFormat.DECIMAL,
            text: '%' + (level + 1) + '.',
            style: { paragraph: { indent: { left: (level + 1) * 720, hanging: 360 } } },
          })),
        },
      ],
    },
    sections: [
      {
        properties: {
          page: {
            size: { width: 12240, height: 15840 },
            margin: { top: 1440, bottom: 1440, left: 1440, right: 1440 },
          },
        },
        children: paragraphs,
      },
    ],
  })
  return Packer.toBlob(word)
}
