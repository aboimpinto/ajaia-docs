import FileIcon from './FileIcon'
import { useState, useEffect, useRef } from 'react'
import {
  ArrowDown,
  ArrowUp,
  ChevronDown,
  CircleHelp,
  Files,
  Folder,
  LockKeyhole,
  Menu,
  Search,
  Star,
  Upload,
  Users,
  X,
} from 'lucide-react'
import { type Doc, type Member, api, root, blank } from './api'
import { Profile, Avatar, Modal } from './controls'
import { Share } from './Share'
import type { FileFormat } from './fileFormat'
import { DocMenu, ImportDialog, Guide, NewDocumentMenu } from './WorkspaceActions'
import DocumentPreview from './DocumentPreview'
import './workspace.css'

const views = [
  { title: 'All documents', Icon: Files },
  { title: 'My documents', Icon: Folder },
  { title: 'Shared with me', Icon: Users },
  { title: 'Starred', Icon: Star },
]
type Dialog = { kind: 'share' | 'delete'; id: string } | { kind: 'import' | 'guide' }
type Sort = 'title' | 'updatedAt' | 'ownerId'
function timeAgo(time: string) {
  const minutes = Math.max(0, Math.floor((Date.now() - Date.parse(time)) / 60000))
  if (!minutes) return 'Just now'
  if (minutes < 60) return minutes + ' min ago'
  if (minutes < 1440) return Math.floor(minutes / 60) + ' hr ago'
  if (minutes < 2880) return 'Yesterday'
  if (minutes < 10080) return Math.floor(minutes / 1440) + ' days ago'
  return new Date(time).toLocaleDateString('en', { month: 'short', day: 'numeric', year: 'numeric' })
}

export default function Workspace({
  initial,
  team,
  me,
  onSwitch,
}: {
  initial: Doc[]
  team: Member[]
  me: Member
  onSwitch: (id: number) => void
}) {
  const [docs, setDocs] = useState(initial)
  const [query, search] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, fail] = useState('')
  const [view, setView] = useState(Number(sessionStorage.view) || 0)
  const [dialog, show] = useState<Dialog>()
  const [drawer, toggle] = useState(false)
  const [collapsed, collapse] = useState(false)
  const [sort, setSort] = useState<Sort>('updatedAt')
  const [asc, ascending] = useState(false)
  const input = useRef<HTMLInputElement>(null)
  const selected = dialog && 'id' in dialog ? docs.find((d) => d.id === dialog.id) : undefined
  const close = () => show(undefined)
  const person = (id: number) => team.find((m) => m.id === id)!
  const isMine = (doc: Doc) => doc.ownerId === me.id
  const starred = docs.filter((d) => d.starred)
  const searching = query.trim().toLowerCase()
  const filtered = docs.filter(
    (d) => [true, isMine(d), !isMine(d), d.starred][view] && d.title.toLowerCase().includes(searching),
  )
  const value = (d: Doc) => (sort === 'ownerId' ? person(d.ownerId).name : d.title)
  const sorted = [...filtered].sort(
    (a, b) =>
      (sort === 'updatedAt'
        ? Date.parse(a.updatedAt) - Date.parse(b.updatedAt)
        : value(a).localeCompare(value(b), undefined, { numeric: true })) * (asc ? 1 : -1),
  )

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        input.current?.focus()
      }
      if (e.key === 'Escape') toggle(false)
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [])

  function navigate(i: number) {
    sessionStorage.view = String(i)
    setView(i)
    search('')
    toggle(false)
  }
  async function create(fileType: FileFormat) {
    fail('')
    setBusy(true)
    try {
      const { id } = await api<{ id: string }>(root, 'POST', {
        title: 'Untitled document',
        fileType,
        content: fileType === 'md' ? { type: 'markdown', text: '' } : blank,
      })
      sessionStorage.view = '0'
      location.assign('?doc=' + id)
    } catch (e) {
      fail((e as Error).message)
      setBusy(false)
    }
  }

  function patch(doc: Doc, changes: Partial<Doc>) {
    setDocs((list) => list.map((d) => (d.id === doc.id ? { ...d, ...changes } : d)))
  }
  async function star(d: Doc) {
    try {
      await api(root + '/' + d.id + '/star', 'PUT', { starred: !d.starred })
      patch(d, { starred: !d.starred })
    } catch (e) {
      fail((e as Error).message)
    }
  }
  async function remove(d: Doc) {
    setBusy(true)
    try {
      await api(root + '/' + d.id + '?version=' + d.version, 'DELETE')
      setDocs((list) => list.filter((item) => item.id !== d.id))
      // A previously unpreviewed document can move into the recent three.
      if (d.preview && docs.length > 3) setDocs(await api<Doc[]>(root))
    } catch (e) {
      fail((e as Error).message)
    } finally {
      setBusy(false)
      close()
    }
  }

  const column = (key: Sort, label: string) => (
    <button
      onClick={() => {
        ascending(sort === key ? !asc : key !== 'updatedAt')
        setSort(key)
      }}
    >
      {label} {sort === key && (asc ? <ArrowUp size={14} /> : <ArrowDown size={14} />)}
    </button>
  )

  return (
    <div className="workspace">
      <header className="top dashboard-top">
        <button
          className="icon drawer-button"
          onClick={() => toggle(!drawer)}
          aria-label="Toggle navigation"
        >
          <Menu size={22} />
        </button>
        <a href="/" className="brand" onClick={() => navigate(0)}>
          <img src="/favicon.svg" width="34" alt="" />
          Ajaia Docs
        </a>
        <div className="search">
          <Search size={18} />
          <input
            ref={input}
            placeholder="Search documents"
            aria-label="Search documents"
            value={query}
            onChange={(e) => search(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') search('')
            }}
          />
          {query ? (
            <button aria-label="Clear search field" onClick={() => search('')}>
              <X size={16} />
            </button>
          ) : (
            <kbd>{navigator.platform.includes('Mac') ? '⌘' : 'Ctrl'} K</kbd>
          )}
        </div>
        <button
          className="icon help"
          title="Help and shortcuts"
          aria-label="Help and shortcuts"
          onClick={() => show({ kind: 'guide' })}
        >
          <CircleHelp size={21} />
        </button>
        <span className="divide" />
        <Profile team={team} me={me} onSwitch={onSwitch} />
      </header>
      {drawer && (
        <button className="shade" aria-label="Close navigation" onClick={() => toggle(false)} />
      )}
      <aside className={drawer ? 'is-open' : ''}>
        <nav aria-label="Workspace">
          <h2>Workspace</h2>
          {views.map(({ title, Icon }, i) => (
            <button key={i} aria-current={i === view ? 'page' : undefined} onClick={() => navigate(i)}>
              <Icon size={19} />
              {title}
            </button>
          ))}
        </nav>
        {starred.length > 0 && (
          <nav className="shortcuts" aria-label="Starred shortcuts">
            <h2>Starred</h2>
            {starred.slice(0, 5).map((d) => (
              <a key={d.id} href={'?doc=' + d.id} title={d.title} aria-label={d.title}>
                <FileIcon type={d.fileType} size={24} />
                <span className="truncate">{d.title}</span>
              </a>
            ))}
          </nav>
        )}
        <button
          className="mobile-help"
          onClick={() => {
            toggle(false)
            show({ kind: 'guide' })
          }}
        >
          <CircleHelp size={17} />
          Help and shortcuts
        </button>
      </aside>
      <main className="library">
        <div className="page-title">
          <h1>{views[view].title}</h1>
          <button className="secondary" onClick={() => show({ kind: 'import' })}>
            <Upload size={17} />
            Import
          </button>
          <NewDocumentMenu disabled={busy} create={create} />
        </div>
        {error && (
          <div role="alert" className="problem">
            {error}
            <button onClick={() => fail('')}>Dismiss</button>
          </div>
        )}
        {view === 0 && !searching && docs.length > 0 && (
          <section className="recent">
            <button
              className="section-heading"
              aria-expanded={!collapsed}
              onClick={() => collapse(!collapsed)}
            >
              Recently edited
              <ChevronDown size={16} />
            </button>
            {!collapsed && (
              <div className="cards">
                {docs.slice(0, 3).map((d) => (
                  <article key={d.id}>
                    <a href={'?doc=' + d.id} aria-label={d.title}>
                      <DocumentPreview doc={d} />
                      <div className="caption">
                        <div className="card-name">
                          <FileIcon type={d.fileType} size={25} />
                          <strong className="truncate">{d.title}</strong>
                        </div>
                        <small>
                          <Avatar member={person(d.ownerId)} />
                          {isMine(d) ? 'You' : person(d.ownerId).name}
                          <span>·</span>
                          {timeAgo(d.updatedAt)}
                        </small>
                      </div>
                    </a>
                    <button
                      className="icon card-star"
                      title={d.starred ? 'Remove star' : 'Add star'}
                      aria-label={(d.starred ? 'Unstar ' : 'Star ') + d.title}
                      onClick={() => star(d)}
                    >
                      <Star size={16} className={d.starred ? 'gold' : ''} />
                    </button>
                  </article>
                ))}
              </div>
            )}
          </section>
        )}
        {searching && (
          <p className="summary">
            {filtered.length} {filtered.length === 1 ? 'result' : 'results'} in{' '}
            {views[view].title.toLowerCase()}
          </p>
        )}
        {filtered.length ? (
          <section aria-label="Document list" className="doc-list">
            <div className="row headings">
              {column('title', 'Name')}
              {column('ownerId', 'Owner')}
              <span>Access</span>
              {column('updatedAt', 'Last edited')}
            </div>
            {sorted.map((d) => (
              <div className="row entry" key={d.id}>
                <a
                  href={'?doc=' + d.id}
                  className="file"
                  aria-label={d.title}
                  aria-description={d.starred ? 'Starred' : undefined}
                >
                  <FileIcon type={d.fileType} />
                  <span className="truncate">{d.title}</span>
                  {d.starred && <Star aria-label="Starred" size={15} className="gold" />}
                </a>
                <div className="owner">
                  <Avatar member={person(d.ownerId)} />
                  {isMine(d) ? 'You' : person(d.ownerId).name}
                </div>
                <span className="access">
                  {isMine(d) ? (
                    d.grants.length ? (
                      <>
                        <Users size={15} />
                        Shared
                      </>
                    ) : (
                      <>
                        <LockKeyhole size={14} />
                        Private
                      </>
                    )
                  ) : d.grants.find((g) => g.memberId === me.id)?.role === 'editor' ? (
                    <>
                      <Users size={15} />
                      Editor
                    </>
                  ) : (
                    <>
                      <Users size={15} />
                      Viewer
                    </>
                  )}
                </span>
                <time title={new Date(d.updatedAt).toLocaleString()}>{timeAgo(d.updatedAt)}</time>
                <DocMenu
                  doc={d}
                  owner={isMine(d)}
                  share={() => show({ kind: 'share', id: d.id })}
                  star={() => star(d)}
                  remove={() => show({ kind: 'delete', id: d.id })}
                />
              </div>
            ))}
          </section>
        ) : (
          <div className="empty">
            <Files size={36} />
            <h2>{searching ? 'No matching documents' : 'No documents here yet'}</h2>
            {searching ? (
              <button onClick={() => search('')}>Clear search</button>
            ) : (
              <p>
                {
                  [
                    'Create or import your first document.',
                    'Create or import your first document.',
                    'Documents shared with this account will appear here.',
                    'Star a document to keep it close at hand.',
                  ][view]
                }
              </p>
            )}
          </div>
        )}
      </main>
      {dialog?.kind === 'guide' && <Guide close={close} />}
      {dialog?.kind === 'import' && <ImportDialog close={close} />}
      {selected && dialog?.kind === 'share' && (
        <Share
          doc={selected}
          team={team}
          close={close}
          onChange={(grants) => patch(selected, { grants })}
        />
      )}
      {selected && dialog?.kind === 'delete' && (
        <Modal
          title="Delete document?"
          description={'“' + selected.title + '” will be permanently deleted for everyone.'}
          close={close}
        >
          <div className="actions">
            <button className="secondary" onClick={close}>
              Cancel
            </button>
            <button className="primary destructive" disabled={busy} onClick={() => remove(selected)}>
              Delete
            </button>
          </div>
        </Modal>
      )}
    </div>
  )
}
