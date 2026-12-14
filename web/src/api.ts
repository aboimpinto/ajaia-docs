import type { JSONContent } from '@tiptap/react'

export type Member = { id: number; name: string }
export type Grant = { memberId: number; role: 'editor' | 'viewer' }
export type Doc = {
  id: string
  title: string
  updatedAt: string
  version: number
  fileType: 'md' | 'txt' | 'doc' | 'docx'
  preview?: JSONContent | null
  ownerId: number
  starred: boolean
  grants: Grant[]
}
export type FullDoc = Doc & { content: JSONContent }
export const root = '/api/documents'
export const blank = { type: 'doc', content: [{ type: 'paragraph' }] }

export class RequestError extends Error {
  status: number
  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

export async function api<T>(path: string, method = 'GET', data?: unknown): Promise<T> {
  const file = data instanceof FormData
  const response = await fetch(path, {
    method,
    headers: {
      'X-Profile': sessionStorage.profile || '1',
      'X-Demo': 'start',
      ...(!file && data ? { 'Content-Type': 'application/json' } : {}),
    },
    body: file ? data : JSON.stringify(data),
  })
  if (!response.ok) {
    const error = await response.json().catch(() => ({}))
    throw new RequestError(
      response.status,
      error.message ||
        (response.status === 413
          ? 'This document is too large to save.'
          : 'Could not complete the request. Try again.'),
    )
  }
  return response.status === 204 ? (undefined as T) : response.json()
}
