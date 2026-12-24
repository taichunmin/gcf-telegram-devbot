import { vi } from 'vitest'

/** A handler ctx whose `send*`, `reply*` and `getBotUsername` (`DevBot`) are mocks; `fields` are merged in. */
export function createCtx (fields: Record<string, unknown> = {}): any {
  return {
    sendMessage: vi.fn(async () => ({})),
    sendRichMessage: vi.fn(async () => ({})),
    replyMessage: vi.fn(async () => ({})),
    replyRichMessage: vi.fn(async () => ({})),
    replyDocument: vi.fn(async () => ({})),
    getBotUsername: vi.fn(async () => 'DevBot'),
    ...fields,
  }
}

/** A mock `next` for calling a middleware directly. */
export function createNext (): ReturnType<typeof vi.fn<() => Promise<void>>> {
  return vi.fn(async () => {})
}
