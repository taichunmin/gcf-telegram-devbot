import { vi } from 'vitest'

/** A handler ctx whose `sendMessage` and `replyMessage` are mocks; `fields` are merged in. */
export function createCtx (fields: Record<string, unknown> = {}): any {
  return { sendMessage: vi.fn(async () => ({})), replyMessage: vi.fn(async () => ({})), ...fields }
}

/** A mock `next` for calling a middleware directly. */
export function createNext (): ReturnType<typeof vi.fn<() => Promise<void>>> {
  return vi.fn(async () => {})
}
