import { useState } from 'react'
import { api, root, type Doc, type Member, type Grant } from './api'
import { Avatar, Modal } from './controls'

export function Share({
  doc,
  team,
  close,
  onChange,
}: {
  doc: Doc
  team: Member[]
  close: () => void
  onChange: (grants: Grant[]) => void
}) {
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  async function grant(member: Member, role: string) {
    setBusy(true)
    setMessage('')
    try {
      const updated = await api<Grant[]>(root + '/' + doc.id + '/access/' + member.id, 'PUT', { role })
      onChange(updated)
      setMessage(
        role === 'none'
          ? member.name + ' no longer has access.'
          : member.name + ' can now ' + (role === 'viewer' ? 'view' : 'edit') + ' this document.',
      )
    } catch (e) {
      setMessage((e as Error).message)
    } finally {
      setBusy(false)
    }
  }
  return (
    <Modal title="Share document" description={doc.title} close={close}>
      <div className="people">
        {team.map((m) => (
          <div key={m.id} className="person">
            <Avatar member={m} />
            {m.name}
            {m.id === doc.ownerId ? (
              <span className="ml-auto text-slate-500">Owner</span>
            ) : (
              <select
                aria-label={m.name + ' access'}
                disabled={busy}
                value={doc.grants.find((g) => g.memberId === m.id)?.role || 'none'}
                onChange={(e) => void grant(m, e.target.value)}
              >
                <option value="none">No access</option>
                <option value="viewer">Viewer</option>
                <option value="editor">Editor</option>
              </select>
            )}
          </div>
        ))}
      </div>
      <p className="hint" aria-live="polite">
        {message || 'Changes save immediately. Switch demo accounts to try access.'}
      </p>
      <div className="actions">
        <button className="primary" onClick={close} disabled={busy}>
          Done
        </button>
      </div>
    </Modal>
  )
}
