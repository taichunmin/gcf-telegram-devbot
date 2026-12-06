import { vi } from 'vitest'

/** A handler ctx whose `replyMessage` is a mock; `fields` are merged in. */
export function createCtx (fields: Record<string, unknown> = {}): any {
  return { replyMessage: vi.fn(async () => ({})), ...fields }
}

/** A mock `next` for calling a middleware directly. */
export function createNext (): ReturnType<typeof vi.fn<() => Promise<void>>> {
  return vi.fn(async () => {})
}
