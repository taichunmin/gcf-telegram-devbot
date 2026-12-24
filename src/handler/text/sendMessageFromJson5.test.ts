import { createCtx, createNext } from 'gcf-telegram-devbot/testHelper'
import { TelegramApiError } from 'node-telegram-bot-api'
import { describe, expect, test } from 'vitest'
import { sendMessageFromJson5Handler } from './sendMessageFromJson5'

describe('sendMessageFromJson5Handler', () => {
  test('sends a Custom Reply parsed from JSON5', async () => {
    const ctx = createCtx({ text: "{ text: '*bold*', parse_mode: 'MarkdownV2', chat_id: 7 }" })
    const next = createNext()
    await sendMessageFromJson5Handler(ctx, next)
    expect(ctx.sendMessage).toHaveBeenCalledWith({ text: '*bold*', parse_mode: 'MarkdownV2', chat_id: 7 })
    expect(ctx.replyMessage).not.toHaveBeenCalled()
    expect(next).not.toHaveBeenCalled()
  })

  test('sends a Custom Reply even when text is not a string', async () => {
    const ctx = createCtx({ text: '{ text: 1 }' })
    const next = createNext()
    await sendMessageFromJson5Handler(ctx, next)
    expect(ctx.sendMessage).toHaveBeenCalledWith({ text: 1 })
    expect(next).not.toHaveBeenCalled()
  })

  test('sends the error message when Telegram rejects the Custom Reply', async () => {
    const ctx = createCtx({ text: "{ text: '' }" })
    ctx.sendMessage.mockRejectedValueOnce(new TelegramApiError(400, 'Bad Request: message text is empty'))
    const next = createNext()
    await sendMessageFromJson5Handler(ctx, next)
    expect(ctx.sendMessage).toHaveBeenCalledTimes(1)
    expect(ctx.replyMessage).toHaveBeenCalledExactlyOnceWith('Custom Reply failed: 400: Bad Request: message text is empty')
    expect(next).not.toHaveBeenCalled()
  })

  test('sends a Custom Reply with rich_message as a Rich Message', async () => {
    const ctx = createCtx({ text: "{ rich_message: { markdown: '# hi' }, chat_id: 7 }" })
    const next = createNext()
    await sendMessageFromJson5Handler(ctx, next)
    expect(ctx.sendRichMessage).toHaveBeenCalledExactlyOnceWith({ rich_message: { markdown: '# hi' }, chat_id: 7 })
    expect(ctx.sendMessage).not.toHaveBeenCalled()
    expect(next).not.toHaveBeenCalled()
  })

  test('sends the error message when Telegram rejects the Rich Message', async () => {
    const ctx = createCtx({ text: '{ rich_message: {} }' })
    ctx.sendRichMessage.mockRejectedValueOnce(new TelegramApiError(400, 'Bad Request: rich message is empty'))
    await sendMessageFromJson5Handler(ctx, createNext())
    expect(ctx.replyMessage).toHaveBeenCalledExactlyOnceWith('Custom Reply failed: 400: Bad Request: rich message is empty')
  })

  test('sends an error message when both text and rich_message are given', async () => {
    const ctx = createCtx({ text: "{ text: 'hi', rich_message: { markdown: 'hi' } }" })
    const next = createNext()
    await sendMessageFromJson5Handler(ctx, next)
    expect(ctx.replyMessage).toHaveBeenCalledExactlyOnceWith('Custom Reply failed: use either text or rich_message, not both')
    expect(ctx.sendMessage).not.toHaveBeenCalled()
    expect(ctx.sendRichMessage).not.toHaveBeenCalled()
    expect(next).not.toHaveBeenCalled()
  })

  test('rethrows errors that are not from Telegram', async () => {
    const ctx = createCtx({ text: "{ text: 'hi' }" })
    ctx.sendMessage.mockRejectedValueOnce(new TypeError('fetch failed'))
    await expect(sendMessageFromJson5Handler(ctx, createNext())).rejects.toThrow('fetch failed')
    expect(ctx.sendMessage).toHaveBeenCalledTimes(1)
    expect(ctx.replyMessage).not.toHaveBeenCalled()
  })

  test.each([
    ['plain text', 'hello'],
    ['JSON5 object without text', '{ foo: 1 }'],
    ['rich message content without rich_message', "{ markdown: '# hi' }"],
    ['JSON5 string', "'hello'"],
    ['JSON5 array', "[{ text: 'a' }]"],
    ['JSON5 null', 'null'],
  ])('passes %s to next', async (_name, text) => {
    const ctx = createCtx({ text })
    const next = createNext()
    await sendMessageFromJson5Handler(ctx, next)
    expect(next).toHaveBeenCalledTimes(1)
    expect(ctx.sendMessage).not.toHaveBeenCalled()
    expect(ctx.replyMessage).not.toHaveBeenCalled()
  })
})
