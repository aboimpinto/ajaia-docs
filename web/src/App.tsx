import { lazy, Suspense, useEffect, useState } from 'react'
import { api, root, type Doc, type Member, type FullDoc } from './api'
import Workspace from './Workspace'
const Editor = lazy(() => import('./Editor'))

const session = api<Member[]>('/api/session', 'POST')
const id = new URLSearchParams(location.search).get('doc')
const home = () => location.assign('/')
const onSwitch = (member: number) => {
  sessionStorage.profile = String(member)
  sessionStorage.view = '0'
  home()
}

export default function App() {
  const [data, setData] = useState<{ team: Member[]; docs: Doc[]; doc?: FullDoc }>()
  const [error, setError] = useState('')
  useEffect(() => {
    let live = true
    session
      .then(async (team) => {
        const result = id
          ? { team, doc: await api<FullDoc>(root + '/' + encodeURIComponent(id)), docs: [] }
          : { team, docs: await api<Doc[]>(root) }
        if (live) setData(result)
      })
      .catch((e) => setError(e.message))
    const restore = (e: PageTransitionEvent) => {
      if (e.persisted) location.reload()
    }
    window.addEventListener('pageshow', restore)
    return () => {
      live = false
      window.removeEventListener('pageshow', restore)
    }
  }, [])
  const loading = <div className="p-10 text-center text-slate-500">Opening workspace…</div>
  if (error)
    return (
      <main className="flex flex-col items-center gap-5 p-12" role="alert">
        {error}
        <button className="secondary" onClick={home}>
          Return to workspace
        </button>
      </main>
    )
  if (!data) return loading
  const me = data.team.find((m) => m.id === Number(sessionStorage.profile || 1)) || data.team[0]
  const props = { me, team: data.team, onSwitch }
  return data.doc ? (
    <Suspense fallback={loading}>
      <Editor initial={data.doc} {...props} onBack={home} />
    </Suspense>
  ) : (
    <Workspace initial={data.docs} {...props} />
  )
}
