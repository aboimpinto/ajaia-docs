import type { Doc } from './api'

const formats = {
  docx: { extension: 'docx', name: 'Word document', label: 'Download Word document' },
  txt: { extension: 'txt', name: 'Plain text', label: 'Download plain text' },
  md: { extension: 'md', name: 'Markdown', label: 'Download Markdown' },
} as const

// "doc" denotes a rich-text draft in storage. Its downloadable format is Markdown.
export function downloadFormat(type: Doc['fileType']) {
  return formats[type === 'doc' ? 'md' : type]
}
