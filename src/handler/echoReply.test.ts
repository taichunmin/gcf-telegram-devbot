import { createCtx, createNext } from 'gcf-telegram-devbot/testHelper'
import { describe, expect, test } from 'vitest'
import { echoReplyHandler } from './echoReply'

describe('echoReplyHandler', () => {
  test('sends the whole Update as JSON when there is an Incoming Message', async () => {
    const body = { update_id: 1, message: { message_id: 1, chat: { id: 1 }, text: 'hi' } }
    const ctx = createCtx({ req: { body }, message: body.message })
    const next = createNext()
    await echoReplyHandler(ctx, next)
    expect(ctx.replyMessage).toHaveBeenCalledWith(JSON.stringify(body))
    expect(next).not.toHaveBeenCalled()
  })

  test('passes to next when there is no Incoming Message', async () => {
    const ctx = createCtx({ req: { body: { update_id: 1 } } })
    const next = createNext()
    await echoReplyHandler(ctx, next)
    expect(next).toHaveBeenCalledTimes(1)
    expect(ctx.replyMessage).not.toHaveBeenCalled()
  })
})
