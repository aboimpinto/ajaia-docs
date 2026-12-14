import { lazy, memo, Suspense, type ReactNode } from 'react'
import type { JSONContent } from '@tiptap/react'
import type { Doc } from './api'
import { downloadFormat } from './fileFormat'

// Render a read-only subset. A preview must never load images, navigate to
// embedded links, or create a nested editor inside the document link.
function block(node: JSONContent, index: number): ReactNode {
  const children = node.content?.map(block)
  switch (node.type) {
    case 'heading': {
      const Heading = node.attrs?.level === 1 ? 'h1' : node.attrs?.level === 2 ? 'h2' : 'h3'
      return <Heading key={index}>{children}</Heading>
    }
    case 'paragraph':
      return <p key={index}>{children}</p>
    case 'blockquote':
      return <blockquote key={index}>{children}</blockquote>
    case 'bulletList':
      return <ul key={index}>{children}</ul>
    case 'orderedList':
      return (
        <ol key={index} start={node.attrs?.start}>
          {children}
        </ol>
      )
    case 'listItem':
      return <li key={index}>{children}</li>
    case 'hardBreak':
      return <br key={index} />
    case 'horizontalRule':
      return <hr key={index} />
    case 'codeBlock':
      return <pre key={index}>{children}</pre>
    case 'image':
      return <i key={index}>Image: {node.attrs?.alt || 'Untitled'}</i>
    case 'text': {
      let text: ReactNode = node.text
      for (const mark of node.marks ?? []) {
        switch (mark.type) {
          case 'bold':
            text = <strong>{text}</strong>
            break
          case 'italic':
            text = <em>{text}</em>
            break
          case 'strike':
            text = <s>{text}</s>
            break
          case 'underline':
            text = <u>{text}</u>
            break
          case 'link':
            text = <span className="preview-link">{text}</span>
            break
          case 'code':
            text = <code>{text}</code>
            break
        }
      }
      return <span key={index}>{text}</span>
    }
    default:
      return children
  }
}

const MarkdownExcerpt = lazy(async () => {
  const { parseMarkdown } = await import('./markdown')
  return { default: ({ source }: { source: string }) => block(parseMarkdown(source).toJSON(), 0) }
})

function hasContent(node: JSONContent): boolean {
  return !!node.text?.trim() || !!node.content?.some(hasContent)
}

export default memo(function DocumentPreview({ doc }: { doc: Doc }) {
  const preview = doc.preview
  return (
    <div className={'preview preview-' + downloadFormat(doc.fileType).extension} aria-hidden="true">
      <div className="preview-sheet">
        <div className="preview-title">{doc.title}</div>
        {!preview ? null : !hasContent(preview) ? (
          <span className="preview-empty">Blank document</span>
        ) : preview.type === 'markdown' ? (
          <Suspense fallback={null}>
            <MarkdownExcerpt source={preview.text ?? ''} />
          </Suspense>
        ) : (
          block(preview, 0)
        )}
      </div>
    </div>
  )
})
