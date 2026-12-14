import FileIcon from './FileIcon'
import Presence from './Presence'
import EditMarkers from './EditMarkers'
import { usePresence } from './usePresence'
import { useEffect, useRef, useState } from 'react'
import { EditorContent, useEditor, useEditorState, type Editor as TextEditor } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import Placeholder from '@tiptap/extension-placeholder'
import { ArrowLeft, CloudCheck, Download, Eye, Star, UserPlus } from 'lucide-react'
import { api, root, type Member, type FullDoc } from './api'
import { Profile } from './controls'
import { Share } from './Share'
import { downloadDocument } from './download'
import { downloadFormat } from './fileFormat'
import { markdownExtensions, parseMarkdown, serializeMarkdown } from './markdown'
import Toolbar from './Toolbar'
import { Autosave, type Status } from './autosave'
import { editRange, type EditRange } from './editRange'

function WordCount({ editor }: { editor: TextEditor }) {
  const words = useEditorState({
    editor,
    selector: ({ editor }) => editor.getText().match(/\S+/g)?.length || 0,
  })
  return (
    <span>
      {words} {words === 1 ? 'word' : 'words'}
    </span>
  )
}

export default function Editor({
  initial,
  team,
  me,
  onBack,
  onSwitch,
}: {
  initial: FullDoc
  team: Member[]
  me: Member
  onBack: () => void
  onSwitch: (id: number) => void
}) {
  const [doc, setDoc] = useState(initial)
  const [title, setTitle] = useState(initial.title)
  const format = downloadFormat(doc.fileType)
  const [downloading, setDownloading] = useState(false)
  const [downloadError, setDownloadError] = useState(false)
  const [sharing, share] = useState(false)
  const [status, setStatus] = useState<Status>('Saved')
  const [problem, showProblem] = useState('')
  const leaving = useRef(false)
  const owner = me.id === doc.ownerId
  const editable = owner || doc.grants.some((g) => g.memberId === me.id && g.role === 'editor')
  const path = root + '/' + doc.id
  const titleInput = useRef<HTMLTextAreaElement>(null)
  const { roster, markEdit } = usePresence(doc.id, me.id, receiveVersion)
  const [save] = useState(
    () =>
      new Autosave(
        initial.version,
        async ({ title, content, location }, version) => {
          const result = await api<{ version: number }>(path, 'PUT', { title, content, version })
          markEdit(result.version, location, true)
          return result
        },
        (state, message) => {
          setStatus(state)
          showProblem(message || '')
        },
      ),
  )

  const markdown = initial.content.type === 'markdown'
  // Retain the imported source until the first body edit, even across a rename.
  const content = useRef(initial.content)
  const [model] = useState(() =>
    markdown ? parseMarkdown(initial.content.text ?? '').toJSON() : initial.content,
  )
  // While typing, point to the start of the change in the last shared version.
  // After autosave, the marker moves to the new caret position.
  const typing = useRef<{ version: number; location: EditRange; sent: number } | null>(null)
  function recordEdit(name: string, location: EditRange, before: EditRange = location) {
    const now = performance.now()
    const prior = typing.current
    const version = save.savedVersion
    if (
      !prior ||
      !save.dirty ||
      prior.version !== version ||
      (location.position === 0) !== (prior.location.position === 0)
    ) {
      typing.current = { version, location: before, sent: now }
      markEdit(version, before)
    } else if (now - prior.sent > 3000) {
      prior.sent = now
      markEdit(version, prior.location)
    }
    save.queue({ title: name, content: content.current, location })
  }

  const editor = useEditor({
    extensions: [
      ...(markdown
        ? markdownExtensions
        : [
            StarterKit.configure({
              link: false,
              codeBlock: false,
              code: false,
              horizontalRule: false,
              heading: { levels: [1, 2, 3] },
            }),
          ]),
      Placeholder.configure({ placeholder: 'Start writing…', showOnlyCurrent: true }),
    ],
    content: model,
    editable,
    immediatelyRender: false,
    editorProps: {
      attributes: {
        'aria-label': 'Document body',
        role: 'textbox',
        'aria-multiline': 'true',
        spellcheck: 'true',
      },
    },
    onUpdate: ({ editor, transaction }) => {
      if (!editable) return
      content.current = markdown
        ? { type: 'markdown', text: serializeMarkdown(editor.state.doc) }
        : editor.getJSON()
      // Use ordered boundaries so dragging backwards highlights the same phrase.
      const { from, to } = editor.state.selection
      const position = Math.max(1, from)
      const inverse = transaction.mapping.invert()
      const prior = Math.max(1, inverse.map(position, -1))
      const end = inverse.map(to, 1)
      recordEdit(
        titleInput.current?.value.trim() || 'Untitled document',
        editRange(editor.state.doc, markdown, position, to),
        editRange(transaction.before, markdown, prior, end),
      )
    },
  })
  useEffect(() => {
    if (initial.title === 'Untitled document' && editable) titleInput.current?.select()
    const warn = (e: BeforeUnloadEvent) => {
      if (save.dirty && !leaving.current) e.preventDefault()
    }
    const key = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault()
        void save.flush()
      }
    }
    const blur = () => {
      if (document.hidden) void save.flush()
    }
    window.addEventListener('beforeunload', warn)
    window.addEventListener('keydown', key)
    document.addEventListener('visibilitychange', blur)
    return () => {
      window.removeEventListener('beforeunload', warn)
      window.removeEventListener('keydown', key)
      document.removeEventListener('visibilitychange', blur)
    }
  }, [save, editable, initial.title, editor])

  async function receiveVersion(version: number) {
    if (!editor || editor.isDestroyed || !save.canReceive(version)) return
    try {
      const remote = await api<FullDoc>(path)
      if (editor.isDestroyed || editor.view.composing) return
      save.receive(remote.version, () => {
        const next = markdown ? parseMarkdown(remote.content.text ?? '').toJSON() : remote.content
        if (!editor.state.doc.eq(editor.schema.nodeFromJSON(next))) {
          const { from, to } = editor.state.selection
          editor
            .chain()
            .setMeta('addToHistory', false)
            .setContent(next, { emitUpdate: false })
            .setTextSelection({ from, to })
            .run()
        }
        content.current = remote.content
        setTitle(remote.title)
        setDoc((current) => ({
          ...current,
          title: remote.title,
          version: remote.version,
          content: remote.content,
        }))
      })
    } catch {
      // A failed background read leaves the local version intact. The next check retries.
    }
  }

  async function copy() {
    if (!editor) return
    try {
      const result = await api<{ id: string }>(root, 'POST', {
        title: 'Copy of ' + (title || 'Untitled document').slice(0, 112),
        content: content.current,
        fileType: doc.fileType,
      })
      leaving.current = true
      location.assign('?doc=' + result.id)
    } catch (e) {
      showProblem((e as Error).message)
    }
  }
  async function star() {
    try {
      await api(path + '/star', 'PUT', { starred: !doc.starred })
      setDoc((d) => ({ ...d, starred: !d.starred }))
    } catch (e) {
      showProblem((e as Error).message)
    }
  }

  return (
    <div className="editor-screen">
      <header className="top editor-top">
        <button
          className="icon"
          aria-label="Back to documents"
          title="Back to documents"
          onClick={async () => {
            if (await save.flush()) onBack()
          }}
        >
          <ArrowLeft size={21} />
        </button>
        <FileIcon type={doc.fileType} size={32} />
        <div className="editor-name">
          {editable ? (
            <button
              className="truncate"
              title="Rename document"
              onClick={() => {
                titleInput.current?.select()
                titleInput.current?.scrollIntoView({ block: 'center' })
              }}
            >
              {doc.title}
            </button>
          ) : (
            <span className="truncate">{doc.title}</span>
          )}
          <button className="icon" title={doc.starred ? 'Unstar' : 'Star'} onClick={star}>
            <Star size={17} className={doc.starred ? 'gold' : ''} />
          </button>
        </div>
        <Presence roster={roster} me={me} team={team} />
        <span className="save" role="status">
          {editable ? (
            <>
              {status === 'Saved' && <CloudCheck size={18} />}
              {status}
            </>
          ) : (
            <>
              <Eye size={16} />
              View only
            </>
          )}
        </span>
        {editor && (
          <button
            type="button"
            aria-label={format.label}
            title={format.label}
            disabled={downloading}
            className="secondary download"
            onClick={async () => {
              setDownloadError(false)
              setDownloading(true)
              try {
                await downloadDocument(doc, editor.state.doc, content.current.text)
              } catch {
                setDownloadError(true)
              } finally {
                setDownloading(false)
              }
            }}
          >
            <Download size={16} />
            <span>{downloading ? '…' : '.' + format.extension}</span>
          </button>
        )}
        {owner && (
          <button className="primary" onClick={() => share(true)}>
            <UserPlus size={16} />
            Share
          </button>
        )}
        <Profile
          team={team}
          me={me}
          onSwitch={async (id) => {
            if (await save.flush()) onSwitch(id)
          }}
        />
      </header>
      {editable && editor && <Toolbar editor={editor} markdown={markdown} />}
      {downloadError && (
        <div className="problem" role="alert">
          Could not prepare the download. Check your connection and try again.
          <button onClick={() => setDownloadError(false)}>Dismiss</button>
        </div>
      )}
      {problem && (
        <div className="problem" role="alert">
          {problem}
          {status === 'Failed' && <button onClick={() => void save.flush()}>Retry</button>}
          <button onClick={copy}>Save a copy</button>
          <button
            onClick={() => {
              if (window.confirm('Discard local changes and reopen the saved version?')) {
                leaving.current = true
                location.reload()
              }
            }}
          >
            Reload
          </button>
        </div>
      )}
      <div className="canvas">
        <div className="paper">
          <textarea
            rows={1}
            ref={titleInput}
            className="title-input"
            aria-label="Document title"
            placeholder="Untitled document"
            readOnly={!editable}
            value={title}
            maxLength={120}
            onChange={(e) => {
              const value = e.target.value.replace(/[\r\n\t]+/g, ' ')
              setTitle(value)
              const name = value.trim() || 'Untitled document'
              setDoc((d) => ({ ...d, title: name }))
              recordEdit(name, { position: 0 })
            }}
            onBlur={() => setTitle(title.trim() || 'Untitled document')}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault()
                editor?.commands.focus('start')
                editor?.view.focus()
              }
            }}
          />
          <EditorContent editor={editor} />
          {editor && status === 'Saved' && (
            <EditMarkers
              editor={editor}
              roster={roster}
              version={save.savedVersion}
              team={team}
              me={me.id}
            />
          )}
        </div>
      </div>
      <footer>
        <div className="document-stats">
          {editor && <WordCount editor={editor} />}
          {markdown && <span>Markdown</span>}
        </div>
        <span>
          {owner ? 'Owned by you' : 'Shared by ' + team.find((m) => m.id === doc.ownerId)?.name}
        </span>
      </footer>
      {sharing && (
        <Share
          doc={doc}
          team={team}
          close={() => share(false)}
          onChange={(grants) => setDoc((d) => ({ ...d, grants }))}
        />
      )}
    </div>
  )
}
