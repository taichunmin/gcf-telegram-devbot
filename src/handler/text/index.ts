import { type MiddlewareComposeFn, middlewareCompose } from 'gcf-telegram-devbot/helper'
import { replyMessageHandler } from './replyMessage'
import { type Context } from 'gcf-telegram-devbot/types'
import * as _ from 'lodash-es'

const handlers: MiddlewareComposeFn<Context<{ text: string }>> = middlewareCompose([
  replyMessageHandler,
])

export const textMessageHandler: MiddlewareComposeFn<Context> = async (ctx, next) => {
  const text = ctx.message?.text
  if (_.isNil(text)) return await next() // pass to next middleware

  await handlers({ ...ctx, text }, next)
}
