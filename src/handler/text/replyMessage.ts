import { type MiddlewareComposeFn } from 'gcf-telegram-devbot/helper'
import { logger } from 'gcf-telegram-devbot/logger'
import { type Context, type ReplyMessageParams } from 'gcf-telegram-devbot/types'
import JSON5 from 'json5'
import * as _ from 'lodash-es'
import { TelegramApiError } from 'node-telegram-bot-api'

function isReplyMessageParams (val: unknown): val is ReplyMessageParams {
  return _.isPlainObject(val) && _.has(val, 'text')
}

/** Custom Reply; if Telegram rejects it, the error message is sent back instead. */
export const replyMessageHandler: MiddlewareComposeFn<Context<{ text: string }>> = async (ctx, next) => {
  let parsed: unknown
  try {
    parsed = JSON5.parse(ctx.text)
  } catch {
    return await next() // not JSON5, pass to next middleware
  }

  if (!isReplyMessageParams(parsed)) return await next() // not a Custom Reply

  try {
    await ctx.replyMessage(parsed)
  } catch (err) {
    if (!(err instanceof TelegramApiError)) throw err
    logger.warn({ err }, 'Custom Reply rejected by Telegram')
    await ctx.replyMessage(`Custom Reply failed: ${err.message}`)
  }
}
