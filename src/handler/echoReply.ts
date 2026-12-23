import { type MiddlewareComposeFn } from 'gcf-telegram-devbot/helper'
import { replyJson } from 'gcf-telegram-devbot/jsonReply'
import { type Context } from 'gcf-telegram-devbot/types'
import * as _ from 'lodash-es'

/** Echo Reply: send the whole Update as JSON back to the Incoming Message's chat. */
export const echoReplyHandler: MiddlewareComposeFn<Context> = async (ctx, next) => {
  if (_.isNil(ctx.message)) return await next() // no Incoming Message, nothing to reply to
  await replyJson(ctx, ctx.req.body)
}
