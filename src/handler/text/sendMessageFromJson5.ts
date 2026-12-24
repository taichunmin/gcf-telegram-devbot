import { type MiddlewareComposeFn } from 'gcf-telegram-devbot/helper'
import { logger } from 'gcf-telegram-devbot/logger'
import { type Context, type CtxSendMessageParams, type CtxSendRichMessageParams } from 'gcf-telegram-devbot/types'
import JSON5 from 'json5'
import * as _ from 'lodash-es'
import { TelegramApiError } from 'node-telegram-bot-api'

function isSendMessageParams (val: unknown): val is CtxSendMessageParams {
  return _.isPlainObject(val) && _.has(val, 'text')
}

function isSendRichMessageParams (val: unknown): val is CtxSendRichMessageParams {
  return _.isPlainObject(val) && _.has(val, 'rich_message')
}

/** Custom Reply, sent as a rich message when it has `rich_message`; if Telegram rejects it, the error message is sent back instead. */
export const sendMessageFromJson5Handler: MiddlewareComposeFn<Context<{ text: string }>> = async (ctx, next) => {
  let parsed: unknown
  try {
    parsed = JSON5.parse(ctx.text)
  } catch {
    return await next() // not JSON5, pass to next middleware
  }

  if (!isSendMessageParams(parsed) && !isSendRichMessageParams(parsed)) return await next() // not a Custom Reply
  if (isSendMessageParams(parsed) && isSendRichMessageParams(parsed)) {
    await ctx.replyMessage('Custom Reply failed: use either text or rich_message, not both')
    return
  }

  try {
    if (isSendRichMessageParams(parsed)) await ctx.sendRichMessage(parsed)
    else await ctx.sendMessage(parsed)
  } catch (err) {
    if (!(err instanceof TelegramApiError)) throw err
    logger.warn({ err }, 'Custom Reply rejected by Telegram')
    await ctx.replyMessage(`Custom Reply failed: ${err.message}`)
  }
}
