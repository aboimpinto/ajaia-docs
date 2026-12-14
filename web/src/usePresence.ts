import { useEffect, useEffectEvent, useRef, useState } from 'react'
import { root } from './api'

type Visitor = { memberId: number; role: 'owner' | 'editor' | 'viewer' }
export type Roster = Visitor[] | 'checking' | 'offline' | 'unavailable'

export function usePresence(documentId: string, memberId: number, onVersion: (version: number) => void) {
  const receive = useEffectEvent(onVersion)
  const channel = useRef<BroadcastChannel | null>(null)
  const [roster, setRoster] = useState<Roster>('checking')
  useEffect(() => {
    // Capture the profile now. Switching accounts changes sessionStorage before pagehide.
    const url = root + '/' + documentId + '/presence/' + crypto.randomUUID()
    // Tabs only signal that something changed. All names and content come from authorized requests.
    const peers =
      typeof BroadcastChannel === 'undefined' ? null : new BroadcastChannel('ajaia:' + documentId)
    channel.current = peers
    const headers = { 'X-Profile': String(memberId) }
    let stopped = false
    let visiting = false
    let joined = false
    let announced = false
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
        if (stopped) return
        setRoster(people)
        receive(Number(response.headers.get('X-Document-Version')))
        if (!announced) {
          announced = true
          peers?.postMessage('joined')
        }
      } catch {
        if (!stopped) setRoster('offline')
      } finally {
        visiting = false
        if (!stopped) timer = window.setTimeout(visit, 4000)
      }
    }

    function leave() {
      if (stopped && !joined) return
      stopped = true
      window.clearTimeout(timer)
      channel.current = null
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
  return { roster, notifySaved: () => channel.current?.postMessage('saved') }
}
