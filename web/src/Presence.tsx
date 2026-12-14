import { useEffect, useState } from 'react'
import { Users, WifiOff } from 'lucide-react'
import { root, type Member } from './api'
import { Avatar, Modal } from './controls'
import './presence.css'

type Visitor = { memberId: number; role: 'owner' | 'editor' | 'viewer' }
type Roster = Visitor[] | 'checking' | 'offline' | 'unavailable'

function usePresence(documentId: string, memberId: number) {
  const [roster, setRoster] = useState<Roster>('checking')
  useEffect(() => {
    // Capture the profile now. Switching accounts changes sessionStorage before pagehide.
    const url = root + '/' + documentId + '/presence/' + crypto.randomUUID()
    const headers = { 'X-Profile': String(memberId) }
    let stopped = false
    let visiting = false
    let joined = false
    let timer: number

    async function visit() {
      if (stopped || visiting) return
      visiting = true
      joined = true
      window.clearTimeout(timer)
      try {
        const response = await fetch(url, { method: 'PUT', headers, signal: AbortSignal.timeout(6000) })
        if ([401, 403, 404].includes(response.status)) {
          if (!stopped) setRoster('unavailable')
          stopped = true
          return
        }
        if (!response.ok) throw new Error()
        const people: Visitor[] = await response.json()
        if (!stopped) setRoster(people)
      } catch {
        if (!stopped) setRoster('offline')
      } finally {
        visiting = false
        if (!stopped) timer = window.setTimeout(visit, 4000)
      }
    }

    function leave() {
      stopped = true
      window.clearTimeout(timer)
      if (joined) {
        joined = false
        // Closing a tab can interrupt this request. The server also expires silent tabs.
        void fetch(url, { method: 'DELETE', headers, keepalive: true }).catch(() => {})
      }
    }
    function resume() {
      if (!document.hidden) void visit()
    }
    timer = window.setTimeout(visit, 0)
    window.addEventListener('pagehide', leave)
    window.addEventListener('online', resume)
    document.addEventListener('visibilitychange', resume)
    return () => {
      window.removeEventListener('pagehide', leave)
      window.removeEventListener('online', resume)
      document.removeEventListener('visibilitychange', resume)
      leave()
    }
  }, [documentId, memberId])
  return roster
}

const roles = { owner: 'Owner', editor: 'Editor', viewer: 'Viewer' }
const messages = {
  checking: 'Checking who is here…',
  offline: 'Cannot check who is here. Retrying shortly.',
  unavailable: 'Presence is unavailable. Reopen the document to check your access.',
}

export default function Presence({
  documentId,
  me,
  team,
}: {
  documentId: string
  me: Member
  team: Member[]
}) {
  const roster = usePresence(documentId, me.id)
  const [open, setOpen] = useState(false)
  const active = Array.isArray(roster) ? roster : []
  const others = team.filter((m) => m.id !== me.id && active.some((v) => v.memberId === m.id))
  const label =
    others.length === 1
      ? others[0].name + ' is here'
      : others.length > 1
        ? others.map((m) => m.name.split(' ')[0]).join(' and ') + ' are here'
        : 'Who’s here'
  const unavailable = roster === 'offline' || roster === 'unavailable'

  return (
    <>
      <button
        className="presence"
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={others.length ? 'Who’s here, ' + label : 'Who’s here'}
        title={Array.isArray(roster) ? label : messages[roster]}
        onClick={() => setOpen(true)}
      >
        {others.length ? (
          <span className="presence-avatars">
            {others.map((m) => (
              <Avatar key={m.id} member={m} />
            ))}
          </span>
        ) : unavailable ? (
          <WifiOff size={16} />
        ) : (
          <Users size={16} />
        )}
        <span>{label}</span>
      </button>
      {open && (
        <Modal
          title="Who’s here"
          description="People who have this document open. Updated every few seconds."
          close={() => setOpen(false)}
        >
          <div aria-live="polite">
            {Array.isArray(roster) ? (
              <ul className="people">
                {active.map(({ memberId, role }) => {
                  const member = team.find((m) => m.id === memberId)!
                  return (
                    <li key={memberId} className="person">
                      <Avatar member={member} />
                      {member.name}
                      {member.id === me.id && ' (you)'}
                      <span className="ml-auto text-slate-500">{roles[role]}</span>
                    </li>
                  )
                })}
              </ul>
            ) : (
              <p>{messages[roster]}</p>
            )}
          </div>
          <p className="hint">Edits save separately. Reopen the document to see a teammate’s changes.</p>
          {active.length === 1 && (
            <p className="hint">
              To try this,{' '}
              <a className="text-blue-700 underline" href="/" target="_blank" rel="noopener">
                open another tab
              </a>
              , switch to a teammate with access and open this document.
            </p>
          )}
          <div className="actions">
            <button className="primary" onClick={() => setOpen(false)}>
              Done
            </button>
          </div>
        </Modal>
      )}
    </>
  )
}
