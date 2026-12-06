import { createCtx, createNext } from 'gcf-telegram-devbot/testHelper'
import { describe, expect, test } from 'vitest'
import { textMessageHandler } from './index'

describe('textMessageHandler', () => {
  test.each([
    ['no Incoming Message', undefined],
    ['an Incoming Message without text', { message_id: 1, chat: { id: 1 } }],
  ])('passes %s to next', async (_name, message) => {
    const ctx = createCtx({ message })
    const next = createNext()
    await textMessageHandler(ctx, next)
    expect(next).toHaveBeenCalledTimes(1)
    expect(ctx.replyMessage).not.toHaveBeenCalled()
  })

  test('sends a Custom Reply without calling next', async () => {
    const ctx = createCtx({ message: { message_id: 1, chat: { id: 1 }, text: "{ text: 'hi' }" } })
    const next = createNext()
    await textMessageHandler(ctx, next)
    expect(ctx.replyMessage).toHaveBeenCalledWith({ text: 'hi' })
    expect(next).not.toHaveBeenCalled()
  })

  test('passes text that is not a Custom Reply to next', async () => {
    const ctx = createCtx({ message: { message_id: 1, chat: { id: 1 }, text: 'hello' } })
    const next = createNext()
    await textMessageHandler(ctx, next)
    expect(next).toHaveBeenCalledTimes(1)
    expect(ctx.replyMessage).not.toHaveBeenCalled()
  })

  test('does not add text to the outer ctx', async () => {
    const ctx = createCtx({ message: { message_id: 1, chat: { id: 1 }, text: 'hello' } })
    await textMessageHandler(ctx, createNext())
    expect(ctx).not.toHaveProperty('text')
  })
})
