import { useLayoutEffect, useRef } from 'react'
import type { Editor } from '@tiptap/react'
import { Selection } from '@tiptap/pm/state'
import type { Member } from './api'
import type { Roster } from './usePresence'
import { resolveRange } from './editRange'

type MarkerProps = {
  editor: Editor
  member: Member
  position: number
  end?: number | null
  remainingMs: number
}

// Measure in the receiving tab. Font sizes and line breaks may differ from the writer's.
function EditMarker({ editor, member, position, end, remainingMs }: MarkerProps) {
  const ref = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const marker = ref.current!
    const paper = marker.parentElement!
    const title = paper.querySelector('textarea')!
    const body = editor.view.dom
    const tag = marker.querySelector<HTMLElement>('.edit-tag')!
    const highlight = 'writer-' + member.id
    const size = editor.state.doc.content.size
    if (position > size || (end && end > size)) {
      marker.hidden = true
      return
    }
    // Use a native highlight so the selection never enters the document or undo history.
    if (end && CSS.highlights) {
      const startNode = editor.view.domAtPos(position, 1)
      const endNode = editor.view.domAtPos(end, -1)
      const range = document.createRange()
      range.setStart(startNode.node, startNode.offset)
      range.setEnd(endNode.node, endNode.offset)
      CSS.highlights.set(highlight, new Highlight(range))
    }
    function place() {
      if (editor.isDestroyed || position > editor.state.doc.content.size) {
        marker.hidden = true
        return
      }
      const origin = paper.getBoundingClientRect()
      const head = position ? Selection.near(editor.state.doc.resolve(position), 1).$head : null
      const caret = head ? editor.view.coordsAtPos(head.pos) : title.getBoundingClientRect()
      const edge = origin.right - paper.clientLeft - 3
      const space = edge - (head ? caret.left : caret.right)
      // Put the name at the change. At the end of a paragraph there is room beside the caret.
      const above = !!head && (!!end || head.pos < head.end())
      marker.dataset.placement = above ? 'above' : 'beside'
      marker.dataset.size = 'full'
      if (above && head && editor.view.coordsAtPos(head.start()).top < caret.top - 5)
        marker.dataset.placement = 'wrapped'
      if (!above && space < tag.offsetWidth + 4) marker.dataset.size = 'first'
      if (!above && space < tag.offsetWidth + 4) marker.dataset.size = 'compact'
      const left = Math.min(head ? caret.left + (above ? 0 : 9) : edge, edge - tag.offsetWidth)
      marker.style.top = (caret.top + caret.bottom) / 2 - origin.top - paper.clientTop + 'px'
      marker.style.setProperty('--caret', caret.left - origin.left - paper.clientLeft + 'px')
      marker.style.setProperty('--label', left - origin.left - paper.clientLeft + 'px')
      marker.style.setProperty('--height', Math.min(34, Math.max(20, caret.bottom - caret.top)) + 'px')
    }
    marker.hidden = false
    const fade = marker.animate([{ opacity: 1 }, { opacity: 0 }], {
      duration: Math.min(350, remainingMs),
      delay: Math.max(0, remainingMs - 350),
      fill: 'forwards',
    })
    place()
    const observer = new ResizeObserver(place)
    for (const element of [paper, body, title]) observer.observe(element)
    const timeout = window.setTimeout(() => {
      marker.hidden = true
      CSS.highlights?.delete(highlight)
    }, remainingMs)
    return () => {
      CSS.highlights?.delete(highlight)
      fade.cancel()
      observer.disconnect()
      window.clearTimeout(timeout)
    }
  }, [editor, member.id, position, end, remainingMs])

  const [first, last] = member.name.split(' ')
  return (
    <div
      ref={ref}
      className={'edit-marker writer-' + member.id}
      data-selection={!!end}
      role="img"
      aria-label={member.name + (position ? ' edited this line' : ' edited the title')}
    >
      <span className="edit-tag" aria-hidden="true">
        <span className="edit-name">
          {first}
          <span> {last}</span>
        </span>
        <span className="edit-initials">
          {first[0]}
          {last[0]}
        </span>
      </span>
    </div>
  )
}

type Props = { editor: Editor; roster: Roster; version: number; team: Member[]; me: number }

export default function EditMarkers({ editor, roster, version, team, me }: Props) {
  if (!Array.isArray(roster)) return null
  return roster.map(({ memberId, edit, remainingMs, role }) => {
    if (memberId === me || role === 'viewer' || edit?.version !== version || !remainingMs) return null
    const member = team.find((person) => person.id === memberId)
    const range = resolveRange(editor.state.doc, edit)
    if (!member || !range) return null
    return (
      <EditMarker
        key={memberId}
        editor={editor}
        member={member}
        position={range.position}
        end={range.end}
        remainingMs={remainingMs}
      />
    )
  })
}
