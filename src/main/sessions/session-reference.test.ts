import { afterEach, expect, it } from 'vitest'
import fs from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { SessionService } from './session-service'
import { SessionReferenceAccess } from '../agent/session-reference-tool'
import type { JsonStore } from '../services/storage'
import type { AppSettings } from '@shared/ipc/api-types'
import { WorktreeService } from '../git/worktree-service'
import { FileAccessService } from '../files/file-access-service'

let root: string
let sessions: SessionService
afterEach(async () => {
  await sessions?.close()
  await fs.rm(root, { recursive: true, force: true })
})

it('reads only selected current-branch messages and revokes access even while a read is pending', async () => {
  root = await fs.realpath(await fs.mkdtemp(path.join(os.tmpdir(), 'session-reference-')))
  const cwd = path.join(root, 'project')
  const other = path.join(root, 'other')
  await Promise.all([cwd, other, path.join(root, 'sessions')].map((dir) => fs.mkdir(dir)))
  const access = new FileAccessService()
  sessions = new SessionService(
    { peek: () => ({ manualConfigDir: root }) } as unknown as JsonStore<AppSettings>,
    new WorktreeService(access),
    access,
    { list: async () => [], close: async () => {} }
  )
  const timestamp = '2026-12-23T00:00:00Z'
  const row = (id: string, parentId: string | null, role: string, content: unknown) => ({
    type: 'message',
    id,
    parentId,
    timestamp,
    message: { role, content }
  })
  const transcript = [
    row('a', null, 'user', 'question'),
    row('b', 'a', 'user', 'off branch'),
    row('c', 'a', 'assistant', [
      { type: 'thinking', thinking: 'hidden' },
      { type: 'image', data: 'binary', mimeType: 'image/png' },
      { type: 'text', text: 'answer' }
    ]),
    row('d', 'c', 'toolResult', [{ type: 'text', text: 'raw tool' }]),
    row('e', 'd', 'user', 'x'.repeat(15_000))
  ]
  for (const id of ['target', 'source', 'other']) {
    const file = path.join(root, 'sessions', id + '.jsonl')
    const header = { type: 'session', version: 3, id, timestamp, cwd: id === 'other' ? other : cwd }
    await fs.writeFile(
      file,
      [header, ...transcript].map((entry) => JSON.stringify(entry)).join('\n') + '\n'
    )
    sessions.cachePath(id, file)
  }
  const request = (id: string, project: string) =>
    new SessionReferenceAccess(
      sessions,
      () => id,
      project,
      () => true
    )
  const scope = request('target', cwd)
  const read = (sessionId: string, access = scope) =>
    access.tool().execute('fixture', { sessionId }, undefined, undefined, undefined as never)
  await expect(read('source')).rejects.toThrow('unavailable')
  for (const id of ['target', 'other', 'missing'])
    await expect(scope.prepare([id], false)).rejects.toThrow('unavailable')
  const grant = await scope.prepare(['source'], false)
  grant?.activate()
  const result = JSON.stringify(await read('source'))
  for (const text of ['answer', 'question', '\\"truncated\\":true']) expect(result).toContain(text)
  for (const text of ['off branch', 'hidden', 'binary', 'raw tool', root])
    expect(result).not.toContain(text)
  expect(result.length).toBeLessThan(13_000)
  await expect(read('source', request('other', other))).rejects.toThrow('unavailable')
  const reading = read('source')
  scope.clear()
  await expect(reading).rejects.toThrow('unavailable')
  const next = await scope.prepare(['source'], false)
  next?.activate()
  await fs.unlink(path.join(root, 'sessions/source.jsonl'))
  await expect(read('source')).rejects.toThrow('unavailable')
})
