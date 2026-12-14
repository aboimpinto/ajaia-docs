import type { Node as EditorNode } from '@tiptap/pm/model'
import type { Doc } from './api'
import { serializeMarkdown } from './markdown'

export function downloadFormat(type: Doc['fileType']) {
  if (type === 'docx') return { extension: 'docx', label: 'Download Word document' }
  if (type === 'txt') return { extension: 'txt', label: 'Download plain text' }
  return { extension: 'md', label: 'Download Markdown' }
}

export async function downloadDocument(doc: Doc, body: EditorNode, source?: string) {
  const { extension } = downloadFormat(doc.fileType)
  let file: Blob
  if (extension === 'docx') {
    const { wordFile } = await import('./word')
    file = await wordFile(doc.title, body)
  } else if (extension === 'txt') {
    const text = body.textBetween(0, body.content.size, '\n', '\n')
    file = new Blob([text], { type: 'text/plain;charset=utf-8' })
  } else {
    file = new Blob([source ?? serializeMarkdown(body)], { type: 'text/markdown;charset=utf-8' })
  }
  const link = document.createElement('a')
  link.href = URL.createObjectURL(file)
  const name = doc.title
    .trim()
    .replace(/[\\/:*?"<>|]/g, '_')
    .replace(/\.(md|txt|docx)$/i, '')
  link.download = (name || 'Untitled document') + '.' + extension
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 1000)
}
