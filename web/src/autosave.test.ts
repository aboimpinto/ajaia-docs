import { expect, it, vi } from 'vitest'
import { Autosave } from './autosave'
import { RequestError, blank } from './api'

const draft = (title: string) => ({ title, content: blank, location: { position: 0 } })

it('keeps only the latest queued edit and saves against the acknowledged version', async () => {
  let acknowledge!: (response: { version: number }) => void
  const pending = new Promise<{ version: number }>((resolve) => (acknowledge = resolve))
  const write = vi.fn().mockReturnValueOnce(pending).mockResolvedValueOnce({ version: 9 })
  const save = new Autosave(7, write, vi.fn())
  save.queue(draft('A'))
  const first = save.flush()
  save.queue(draft('AB'))
  save.queue(draft('ABC'))
  expect(save.flush()).toBe(first)
  expect(write).toHaveBeenCalledTimes(1)
  acknowledge({ version: 8 })
  expect(await first).toBe(true)
  expect(write.mock.calls).toEqual([
    [draft('A'), 7],
    [draft('ABC'), 8],
  ])
  expect(save.dirty).toBe(false)
})

it('retains the unsaved snapshot after network failure and allows retry', async () => {
  const write = vi.fn().mockRejectedValueOnce(new Error('Offline')).mockResolvedValueOnce({ version: 2 })
  const save = new Autosave(1, write, vi.fn())
  save.queue(draft('New'))
  expect(await save.flush()).toBe(false)
  expect(save.dirty).toBe(true)
  expect(await save.flush()).toBe(true)
  expect(write.mock.calls[1]).toEqual([draft('New'), 1])
})

it('reports a conflict without advancing to an unseen version', async () => {
  const report = vi.fn()
  const save = new Autosave(5, vi.fn().mockRejectedValue(new RequestError(409, 'Changed')), report)
  save.queue(draft('Mine'))
  expect(await save.flush()).toBe(false)
  expect(report).toHaveBeenLastCalledWith('Conflict', 'Changed')
  expect(save.dirty).toBe(true)
})

it('accepts newer saved content once and uses its version for the next edit', async () => {
  const write = vi.fn().mockResolvedValue({ version: 5 })
  const save = new Autosave(1, write, vi.fn())
  const apply = vi.fn()
  save.receive(4, apply)
  save.receive(4, apply)
  save.receive(3, apply)
  expect(apply).toHaveBeenCalledTimes(1)
  save.queue(draft('Next'))
  await save.flush()
  expect(write).toHaveBeenCalledWith(draft('Next'), 4)
})

it('protects edits made while a remote change was loading, including failed saves', async () => {
  const save = new Autosave(3, vi.fn().mockRejectedValue(new Error('Offline')), vi.fn())
  const apply = vi.fn()
  expect(save.canReceive(4)).toBe(true)
  save.queue(draft('Mine'))
  save.receive(4, apply)
  const pending = save.flush()
  save.receive(4, apply)
  await pending
  save.receive(4, apply)
  expect(apply).not.toHaveBeenCalled()
  expect(save.dirty).toBe(true)
})
