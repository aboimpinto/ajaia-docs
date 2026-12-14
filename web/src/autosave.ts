import type { JSONContent } from '@tiptap/react'
import { RequestError } from './api'

export type EditRange = { position: number; end?: number }
type Draft = { title: string; content: JSONContent; location: EditRange }
type Save = (draft: Draft, version: number) => Promise<{ version: number }>
export type Status = 'Saved' | 'Unsaved' | 'Saving…' | 'Conflict' | 'Failed'

// One in-flight write per editor. Changes arriving during a write replace the queued
// snapshot, never the request already on the wire. Flush also waits for that queue.
export class Autosave {
  private next?: Draft
  private running?: Promise<boolean>
  private timer?: ReturnType<typeof setTimeout>
  private version: number
  private write: Save
  private report: (status: Status, message?: string) => void

  constructor(version: number, write: Save, report: Autosave['report']) {
    this.version = version
    this.write = write
    this.report = report
  }

  get savedVersion() {
    return this.version
  }

  get dirty() {
    return !!this.next || !!this.running
  }

  canReceive(version: number) {
    return !this.dirty && version > this.version
  }

  // Recheck after the network request. Typing or a completed save can make a response stale.
  receive(version: number, apply: () => void) {
    if (!this.canReceive(version)) return
    apply()
    this.version = version
  }

  queue(draft: Draft) {
    this.next = draft
    clearTimeout(this.timer)
    this.report('Unsaved')
    this.timer = setTimeout(() => void this.flush(), 550)
  }

  flush(): Promise<boolean> {
    clearTimeout(this.timer)
    if (this.running) return this.running
    if (!this.next) return Promise.resolve(true)
    this.running = this.drain().finally(() => {
      this.running = undefined
    })
    return this.running
  }

  private async drain(): Promise<boolean> {
    while (this.next) {
      const draft = this.next
      this.next = undefined
      this.report('Saving…')
      try {
        this.version = (await this.write(draft, this.version)).version
      } catch (error) {
        clearTimeout(this.timer)
        this.next ??= draft
        this.report(
          error instanceof RequestError && error.status === 409 ? 'Conflict' : 'Failed',
          error instanceof Error ? error.message : 'Could not save changes.',
        )
        return false
      }
    }
    this.report('Saved')
    return true
  }
}
