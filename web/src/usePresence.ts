import { useEffect, useEffectEvent, useRef, useState } from 'react'
import { root } from './api'
import type { EditRange } from './editRange'

type EditLocation = EditRange & { version: number }
type Visitor = {
  memberId: number
  role: 'owner' | 'editor' | 'viewer'
  edit?: EditLocation | null
  remainingMs: number
}
export type Roster = Visitor[] | 'checking' | 'offline' | 'unavailable'

export function usePresence(documentId: string, memberId: number, onVersion: (version: number) => void) {
  const receive = useEffectEvent(onVersion)
  const publish = useRef<((edit: EditLocation, saved: boolean) => void) | null>(null)
  const [roster, setRoster] = useState<Roster>('checking')
  useEffect(() => {
    // Capture the profile now. Switching accounts changes sessionStorage before pagehide.
    const url = root + '/' + documentId + '/presence/' + crypto.randomUUID()
    // Tabs only signal that something changed. All names and content come from authorized requests.
    const peers =
      typeof BroadcastChannel === 'undefined' ? null : new BroadcastChannel('ajaia:' + documentId)
    const headers = { 'X-Profile': String(memberId) }
    let stopped = false
    let visiting = false
    let joined = false
    let announced = false
    let timer: number
    let hasPeers = false
    let pending: EditLocation | undefined
    let refresh = false
    // Coalesce updates while a check-in is in flight. Never send the actual draft.
    publish.current = (edit, saved) => {
      if (stopped) return
      if (!hasPeers) {
        if (saved) peers?.postMessage('saved')
        return
      }
      pending = edit
      void visit()
    }

    async function visit() {
      if (stopped) return
      if (visiting) {
        refresh = true
        return
      }
      const edit = pending
      pending = undefined
      refresh = false
      visiting = true
      joined = true
      window.clearTimeout(timer)
      try {
        const response = await fetch(url, {
          method: 'PUT',
          headers: edit ? { ...headers, 'Content-Type': 'application/json' } : headers,
          body: JSON.stringify(edit),
          signal: AbortSignal.timeout(6000),
        })
        if ([401, 403, 404].includes(response.status)) {
          if (!stopped) setRoster('unavailable')
          stopped = true
          return
        }
        if (!response.ok) throw new Error()
        const people: Visitor[] = await response.json()
        if (stopped) return
        hasPeers = people.some((person) => person.memberId !== memberId)
        setRoster(people)
        if (edit) peers?.postMessage('editing')
        receive(Number(response.headers.get('X-Document-Version')))
        if (!announced) {
          announced = true
          peers?.postMessage('joined')
        }
      } catch {
        if (!stopped) setRoster('offline')
      } finally {
        visiting = false
        if (!stopped) timer = window.setTimeout(visit, refresh ? 0 : 4000)
      }
    }

    function leave() {
      if (stopped && !joined) return
      stopped = true
      window.clearTimeout(timer)
      publish.current = null
      peers?.close()
      if (joined) {
        joined = false
        // Closing a tab can interrupt this request. The server also expires silent tabs.
        void fetch(url, { method: 'DELETE', headers, keepalive: true }).catch(() => {})
      }
    }
    function resume() {
      if (!document.hidden) void visit()
    }
    if (peers) peers.onmessage = () => void visit()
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
  return {
    roster,
    markEdit: (version: number, location: EditRange, saved = false) =>
      publish.current?.({ version, ...location }, saved),
  }
}
