import { createCtx, createNext } from 'gcf-telegram-devbot/testHelper'
import { describe, expect, test } from 'vitest'
import { echoReplyHandler } from './echoReply'

describe('echoReplyHandler', () => {
  test('sends the whole Update as JSON when there is an Incoming Message', async () => {
    const body = { update_id: 1, message: { message_id: 1, chat: { id: 1 }, text: 'hi' } }
    const ctx = createCtx({ req: { body }, message: body.message })
    const next = createNext()
    await echoReplyHandler(ctx, next)
    expect(ctx.replyMessage).toHaveBeenCalledWith({
      text: ['**>```json', JSON.stringify(body, null, 2), '```||'].join('\n'),
      parse_mode: 'MarkdownV2',
    })
    expect(next).not.toHaveBeenCalled()
  })

  test('escapes ` and \\ inside the code block', async () => {
    const body = { update_id: 1, message: { message_id: 1, chat: { id: 1 }, text: 'a`b\\c' } }
    const ctx = createCtx({ req: { body }, message: body.message })
    await echoReplyHandler(ctx, createNext())
    expect(ctx.replyMessage).toHaveBeenCalledWith(expect.objectContaining({
      text: expect.stringContaining('"text": "a\\`b\\\\\\\\c"'),
    }))
  })

  test('falls back to compact plain JSON when the indented JSON is too long', async () => {
    const text = 'x'.repeat(4096 - 100)
    const body = { update_id: 1, message: { message_id: 1, chat: { id: 1 }, text } }
    expect(JSON.stringify(body, null, 2).length).toBeGreaterThan(4096)
    expect(JSON.stringify(body).length).toBeLessThanOrEqual(4096)
    const ctx = createCtx({ req: { body }, message: body.message })
    await echoReplyHandler(ctx, createNext())
    expect(ctx.replyMessage).toHaveBeenCalledWith(JSON.stringify(body))
  })

  test('sends a JSON file when the compact JSON is too long', async () => {
    const body = { update_id: 1, message: { message_id: 1, chat: { id: 1 }, text: 'x'.repeat(4096) } }
    const ctx = createCtx({ req: { body }, message: body.message })
    await echoReplyHandler(ctx, createNext())
    expect(ctx.replyMessage).not.toHaveBeenCalled()
    const [{ document }] = ctx.replyDocument.mock.calls[0]
    expect(document.meta.filename).toBe('1_1.json')
    expect(JSON.parse(await document.data.text())).toEqual(body)
  })

  test('passes to next when there is no Incoming Message', async () => {
    const ctx = createCtx({ req: { body: { update_id: 1 } } })
    const next = createNext()
    await echoReplyHandler(ctx, next)
    expect(next).toHaveBeenCalledTimes(1)
    expect(ctx.replyMessage).not.toHaveBeenCalled()
  })
})
