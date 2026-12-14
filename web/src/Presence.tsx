import { useState } from 'react'
import { Users, WifiOff } from 'lucide-react'
import type { Member } from './api'
import type { Roster } from './usePresence'
import { Avatar, Modal } from './controls'
import './presence.css'

const roles = { owner: 'Owner', editor: 'Editor', viewer: 'Viewer' }
const messages = {
  checking: 'Checking who is here…',
  offline: 'Cannot check who is here. Retrying shortly.',
  unavailable: 'Presence is unavailable. Reopen the document to check your access.',
}

export default function Presence({ roster, me, team }: { roster: Roster; me: Member; team: Member[] }) {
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
        className={others.length ? 'presence together' : 'presence'}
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
          <p className="hint">
            A colored name marks the last line a teammate edited. Saved changes appear automatically when
            you have no pending edits.
          </p>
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
