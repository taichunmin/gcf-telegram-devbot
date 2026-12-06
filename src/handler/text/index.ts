import { type MiddlewareComposeFn, middlewareCompose } from 'gcf-telegram-devbot/helper'
import { replyMessageHandler } from './replyMessage'
import { cmdHandler } from './cmd'
import { calcHandler } from './calc'
import { type Context } from 'gcf-telegram-devbot/types'
import * as _ from 'lodash-es'

const handlers: MiddlewareComposeFn<Context<{ text: string }>> = middlewareCompose([
  cmdHandler,
  calcHandler,
  replyMessageHandler,
])

export const textMessageHandler: MiddlewareComposeFn<Context> = async (ctx, next) => {
  const text = ctx.message?.text
  if (_.isNil(text)) return await next() // pass to next middleware

  await handlers({ ...ctx, text }, next)
}
