import FileIcon from './FileIcon'
import { useRef, useState } from 'react'
import {
  ChevronDown,
  ExternalLink,
  MoreHorizontal,
  Plus,
  Share2,
  Star,
  Trash2,
  UploadCloud,
} from 'lucide-react'
import * as Menu from '@radix-ui/react-dropdown-menu'
import { newDocumentFormats, type FileFormat } from './fileFormat'
import { Modal } from './controls'
import { api, root, type Doc } from './api'

export function NewDocumentMenu({
  disabled,
  create,
}: {
  disabled: boolean
  create: (type: FileFormat) => void
}) {
  return (
    <Menu.Root>
      <Menu.Trigger className="primary new-document" disabled={disabled}>
        <Plus size={18} />
        New document
        <ChevronDown size={16} />
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Content className="menu format-menu" align="end" sideOffset={6} collisionPadding={12}>
          {newDocumentFormats.map(({ extension, name }) => (
            <Menu.Item
              key={extension}
              aria-label={name}
              textValue={name}
              onSelect={() => create(extension)}
            >
              <FileIcon type={extension} size={28} />
              {name}
              <small>.{extension}</small>
            </Menu.Item>
          ))}
        </Menu.Content>
      </Menu.Portal>
    </Menu.Root>
  )
}

function importType(file: File) {
  if (/\.docx$/i.test(file.name)) return 'docx'
  if (/\.md$/i.test(file.name)) return 'md'
  if (/\.txt$/i.test(file.name)) return 'txt'
}

export function ImportDialog({ close }: { close: () => void }) {
  const input = useRef<HTMLInputElement>(null)
  const [file, setFile] = useState<File>()
  const [error, fail] = useState('')
  const [busy, setBusy] = useState(false)
  const [hover, setHover] = useState(false)

  const type = file && importType(file)

  function choose(file?: File) {
    if (!file) return
    setFile(undefined)
    const kind = importType(file)
    if (!kind) return fail('Choose a .txt, .md or .docx file.')
    if (!file.size) return fail('Choose a non-empty file.')
    if (kind === 'docx' && file.size > 5 * 1024 * 1024) return fail('Choose a Word file up to 5 MB.')
    if (kind !== 'docx' && file.size > 102400)
      return fail('Choose a text or Markdown file up to 100 KB.')
    fail('')
    setFile(file)
  }

  async function upload() {
    if (!file || busy) return
    const data = new FormData()
    data.set('file', file)
    setBusy(true)
    try {
      const result = await api<{ id: string }>(root + '/import', 'POST', data)
      sessionStorage.view = '0'
      location.assign('?doc=' + result.id)
    } catch (e) {
      fail((e as Error).message)
      setBusy(false)
    }
  }

  return (
    <Modal
      title="Import a document"
      description="Import Word, Markdown or plain text for editing."
      close={() => {
        if (!busy) close()
      }}
    >
      <input
        type="file"
        accept=".txt,.md,.docx,text/plain,text/markdown,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
        hidden
        ref={input}
        aria-label="Import file"
        onChange={(e) => {
          choose(e.target.files?.[0])
          e.target.value = ''
        }}
      />
      <button
        className={'dropzone ' + (hover ? 'drag' : '')}
        onClick={() => input.current?.click()}
        disabled={busy}
        onDragOver={(e) => {
          e.preventDefault()
          setHover(true)
        }}
        onDragLeave={() => setHover(false)}
        onDrop={(e) => {
          e.preventDefault()
          setHover(false)
          choose(e.dataTransfer.files[0])
        }}
      >
        {type ? <FileIcon type={type} size={42} /> : <UploadCloud size={28} />}
        {file ? file.name : 'Drop a file here or browse'}
        <small>
          Word (.docx) · Up to 5 MB
          <br />
          UTF-8 .txt or .md · 100 KB max · 4,000 lines
        </small>
      </button>
      {type === 'docx' && !error && (
        <p className="word-hint">
          Word imports keep text and basic formatting. Tables become paragraphs. Images and page layouts
          are skipped.
        </p>
      )}
      {error && <p role="alert">{error}</p>}
      <div className="actions">
        <button className="secondary" disabled={busy} onClick={close}>
          Cancel
        </button>
        <button className="primary" disabled={!file || busy} onClick={upload}>
          {busy ? 'Importing…' : 'Import document'}
        </button>
      </div>
    </Modal>
  )
}

export function DocMenu({
  doc,
  owner,
  share,
  star,
  remove,
}: {
  doc: Doc
  owner: boolean
  share: () => void
  star: () => void
  remove: () => void
}) {
  return (
    <Menu.Root>
      <Menu.Trigger className="icon" title="More actions" aria-label={'Actions for ' + doc.title}>
        <MoreHorizontal size={19} />
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Content className="menu" align="end" sideOffset={4}>
          <Menu.Item onSelect={() => location.assign('?doc=' + doc.id)}>
            <ExternalLink size={16} />
            Open
          </Menu.Item>
          <Menu.Item onSelect={star}>
            <Star size={16} />
            {doc.starred ? 'Remove star' : 'Add star'}
          </Menu.Item>
          {owner && (
            <>
              <Menu.Item onSelect={share}>
                <Share2 size={16} />
                Share
              </Menu.Item>
              <Menu.Separator />
              <Menu.Item className="danger" onSelect={remove}>
                <Trash2 size={16} />
                Delete
              </Menu.Item>
            </>
          )}
        </Menu.Content>
      </Menu.Portal>
    </Menu.Root>
  )
}

export function Guide({ close }: { close: () => void }) {
  return (
    <Modal
      title="Using Ajaia Docs"
      description="This browser has its own demo workspace. Use sample content only."
      close={close}
    >
      <div className="guide">
        <strong>Choose a file type</strong>
        <p>
          Choose New document, then Markdown, Word or plain text. Downloads keep the selected format.
          Text files omit styling when downloaded. Export a PDF from any document or a Markdown copy from
          Word or plain text.
        </p>
        <strong>Try sharing</strong>
        <p>
          Open a document you own and choose Share. Give a teammate viewer or editor access. Switch
          accounts in the top right, then open Shared with me.
        </p>
        <strong>Editing together</strong>
        <p>
          Select Who’s here beside the save indicator to see teammates. Their saved changes appear
          automatically when you have no pending edits. If edits conflict, save a separate copy.
        </p>
        <strong>Keyboard shortcuts</strong>
        {['Search documents|K', 'Save now|S', 'Bold|B', 'Italic|I', 'Underline|U', 'Undo|Z'].map((k) => {
          const [label, key] = k.split('|')
          return (
            <div key={key}>
              {label}
              <kbd>Ctrl / ⌘ + {key}</kbd>
            </div>
          )
        })}
      </div>
      <div className="actions">
        <button className="primary" onClick={close}>
          Got it
        </button>
      </div>
    </Modal>
  )
}
