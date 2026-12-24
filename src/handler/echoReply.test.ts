import { createCtx, createNext } from 'gcf-telegram-devbot/testHelper'
import { TelegramApiError } from 'node-telegram-bot-api'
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

  /** An Update whose indented JSON is exactly `length` long. */
  function createBody (length: number): any {
    const body = { update_id: 1, message: { message_id: 1, chat: { id: 1 }, text: '' } }
    body.message.text = 'x'.repeat(length - JSON.stringify(body, null, 2).length)
    return body
  }

  test('sends a message at the text length limit', async () => {
    const body = createBody(4096)
    const ctx = createCtx({ req: { body }, message: body.message })
    await echoReplyHandler(ctx, createNext())
    expect(ctx.replyMessage).toHaveBeenCalledTimes(1)
    expect(ctx.replyRichMessage).not.toHaveBeenCalled()
  })

  test.each([4097, 32768])('sends a Rich Message when the JSON is %d long', async length => {
    const body = createBody(length)
    const ctx = createCtx({ req: { body }, message: body.message })
    await echoReplyHandler(ctx, createNext())
    expect(ctx.replyRichMessage).toHaveBeenCalledExactlyOnceWith({
      rich_message: {
        blocks: [{
          type: 'expandable_blockquote',
          blocks: [{ type: 'pre', text: JSON.stringify(body, null, 2), language: 'json' }],
        }],
        skip_entity_detection: true,
      },
    })
    expect(ctx.replyMessage).not.toHaveBeenCalled()
    expect(ctx.replyDocument).not.toHaveBeenCalled()
  })

  test('sends a JSON file when the JSON is too long for a Rich Message', async () => {
    const body = createBody(32769)
    const ctx = createCtx({ req: { body }, message: body.message })
    await echoReplyHandler(ctx, createNext())
    expect(ctx.replyMessage).not.toHaveBeenCalled()
    expect(ctx.replyRichMessage).not.toHaveBeenCalled()
    const [{ document }] = ctx.replyDocument.mock.calls[0]
    expect(document.meta.filename).toBe('1_1.json')
    expect(JSON.parse(await document.data.text())).toEqual(body)
  })

  test('sends a JSON file when Telegram rejects the Rich Message', async () => {
    const body = createBody(5000)
    const ctx = createCtx({ req: { body }, message: body.message })
    ctx.replyRichMessage.mockRejectedValueOnce(new TelegramApiError(400, 'Bad Request'))
    await echoReplyHandler(ctx, createNext())
    expect(ctx.replyDocument).toHaveBeenCalledTimes(1)
  })

  test.each([
    ['429', new TelegramApiError(429, 'Too Many Requests')],
    ['network', new TypeError('fetch failed')],
  ])('rethrows a %s error from the Rich Message', async (_name, err) => {
    const body = createBody(5000)
    const ctx = createCtx({ req: { body }, message: body.message })
    ctx.replyRichMessage.mockRejectedValueOnce(err)
    await expect(echoReplyHandler(ctx, createNext())).rejects.toBe(err)
    expect(ctx.replyDocument).not.toHaveBeenCalled()
  })

  test('passes to next when there is no Incoming Message', async () => {
    const ctx = createCtx({ req: { body: { update_id: 1 } } })
    const next = createNext()
    await echoReplyHandler(ctx, next)
    expect(next).toHaveBeenCalledTimes(1)
    expect(ctx.replyMessage).not.toHaveBeenCalled()
  })
})
