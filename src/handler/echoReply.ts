import { type MiddlewareComposeFn } from 'gcf-telegram-devbot/helper'
import { type Context } from 'gcf-telegram-devbot/types'
import * as _ from 'lodash-es'

/** Telegram's limit on message text, counted in UTF-16 code units after entities are parsed. */
const MAX_TEXT_LENGTH = 4096

/** Inside a MarkdownV2 code block, only ` and \ must be escaped. */
function escapeCode (text: string): string {
  return text.replace(/[`\\]/g, '\\$&')
}

/**
 * Echo Reply: send the whole Update as JSON back to the Incoming Message's chat.
 * Prefer indented JSON in a collapsed code block; if that is too long, fall back to compact plain JSON.
 */
export const echoReplyHandler: MiddlewareComposeFn<Context> = async (ctx, next) => {
  if (_.isNil(ctx.message)) return await next() // no Incoming Message, nothing to reply to
  const pretty = JSON.stringify(ctx.req.body, null, 2)
  // Markdown markers are not counted, so the visible length is the JSON itself
  if (pretty.length > MAX_TEXT_LENGTH) return await ctx.replyMessage(JSON.stringify(ctx.req.body))
  await ctx.replyMessage({
    text: ['**>```json', escapeCode(pretty), '```||'].join('\n'),
    parse_mode: 'MarkdownV2',
  })
}
