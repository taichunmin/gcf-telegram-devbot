import { createCtx, createNext } from 'gcf-telegram-devbot/testHelper'
import { NetworkError, TelegramApiError } from 'node-telegram-bot-api'
import { describe, expect, test, vi } from 'vitest'
import { createApiQueryCmd } from './apiQuery'

const message = { message_id: 1, chat: { id: 42 }, from: { id: 7 } }

describe('createApiQueryCmd', () => {
  test('replies with the result as JSON', async () => {
    const api = {}
    const call = vi.fn(async () => ({ id: 1 }))
    const ctx = createCtx({ api, message, cmdText: '{ a: 1 }' })
    const next = createNext()
    await createApiQueryCmd('getChat', call)(ctx, next)
    expect(call).toHaveBeenCalledExactlyOnceWith(api, { a: 1 })
    expect(ctx.replyMessage).toHaveBeenCalledExactlyOnceWith({
      text: ['**>```json', JSON.stringify({ id: 1 }, null, 2), '```||'].join('\n'),
      parse_mode: 'MarkdownV2',
    })
    expect(next).not.toHaveBeenCalled()
  })

  test.each([
    ['', { chat_id: 42, user_id: 7 }],
    ['{ chat_id: null }', { chat_id: 42, user_id: 7 }],
    ["{ chat_id: '@foo' }", { chat_id: '@foo', user_id: 7 }],
    ['{ chat_id: -1, user_id: 2 }', { chat_id: -1, user_id: 2 }],
  ])('fills in the omitted defaults for "%s"', async (cmdText, expected) => {
    const call = vi.fn(async () => true)
    await createApiQueryCmd('getChat', call, ['chat_id', 'user_id'])(createCtx({ api: {}, message, cmdText }), createNext())
    expect(call).toHaveBeenCalledWith({}, expected)
  })

  test.each(['-100123', '[1]', 'null', '{ chat_id: '])('replies an error without calling the method for params %s', async cmdText => {
    const call = vi.fn()
    const ctx = createCtx({ api: {}, message, cmdText })
    await createApiQueryCmd('getChat', call)(ctx, createNext())
    expect(call).not.toHaveBeenCalled()
    expect(ctx.replyMessage).toHaveBeenCalledExactlyOnceWith(expect.stringMatching(/^getChat failed: params must be a JSON5 object/))
  })

  test('replies the error message when Telegram rejects the request', async () => {
    const call = vi.fn().mockRejectedValue(new TelegramApiError(400, 'Bad Request: chat not found'))
    const ctx = createCtx({ api: {}, message, cmdText: '' })
    await createApiQueryCmd('getChat', call)(ctx, createNext())
    expect(ctx.replyMessage).toHaveBeenCalledExactlyOnceWith('getChat failed: 400: Bad Request: chat not found')
  })

  test('replies the error message when the request fails', async () => {
    const call = vi.fn().mockRejectedValue(new NetworkError('Network request failed: getChat'))
    const ctx = createCtx({ api: {}, message, cmdText: '' })
    await createApiQueryCmd('getChat', call)(ctx, createNext())
    expect(ctx.replyMessage).toHaveBeenCalledExactlyOnceWith('getChat failed: Network request failed: getChat')
  })

  test('attaches the params actually sent to the error', async () => {
    const err = new TelegramApiError(400, 'Bad Request: chat not found')
    const ctx = createCtx({ api: {}, message, cmdText: '{ a: 1 }' })
    await createApiQueryCmd('getChat', vi.fn().mockRejectedValue(err), ['chat_id'])(ctx, createNext())
    expect(err).toHaveProperty('data.apiQuery', { method: 'getChat', params: { a: 1, chat_id: 42 } })
  })

  test('rethrows unexpected errors', async () => {
    const call = vi.fn().mockRejectedValue(new TypeError('oops'))
    const ctx = createCtx({ api: {}, message, cmdText: '' })
    await expect(createApiQueryCmd('getChat', call)(ctx, createNext())).rejects.toThrow('oops')
    expect(ctx.replyMessage).not.toHaveBeenCalled()
  })

  test('throws when the API client is not initialized', async () => {
    await expect(createApiQueryCmd('getChat', vi.fn())(createCtx({ cmdText: '' }), createNext())).rejects.toThrow('API client not initialized')
  })

  test('falls back to compact JSON, then to a JSON file, as the result gets longer', async () => {
    const compact = Array.from({ length: 1500 }, () => 1) // 3001 chars compact, more than 4096 indented
    const ctx = createCtx({ api: {}, message, cmdText: '' })
    await createApiQueryCmd('getChat', async () => compact)(ctx, createNext())
    expect(ctx.replyMessage).toHaveBeenCalledExactlyOnceWith(JSON.stringify(compact))
    expect(ctx.replyDocument).not.toHaveBeenCalled()

    const long = createCtx({ api: {}, message, cmdText: '' })
    await createApiQueryCmd('getChat', async () => 'x'.repeat(4095))(long, createNext())
    expect(long.replyMessage).not.toHaveBeenCalled()
    const [{ document }] = long.replyDocument.mock.calls[0]
    expect(document.meta.filename).toBe('42_1.json')
    expect(await document.data.text()).toBe(JSON.stringify('x'.repeat(4095)))
  })
})
