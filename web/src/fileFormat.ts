import type { Doc } from './api'

const formats = {
  md: { extension: 'md', name: 'Markdown', label: 'Download Markdown' },
  docx: { extension: 'docx', name: 'Word document', label: 'Download Word document' },
  txt: { extension: 'txt', name: 'Plain text', label: 'Download plain text' },
} as const

export type FileFormat = keyof typeof formats
export const newDocumentFormats = Object.values(formats)

// "doc" denotes a rich-text draft in storage. Its downloadable format is Markdown.
export function downloadFormat(type: Doc['fileType']) {
  return formats[type === 'doc' ? 'md' : type]
}
