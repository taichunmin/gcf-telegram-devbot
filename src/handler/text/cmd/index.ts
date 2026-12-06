import { type MiddlewareComposeFn } from 'gcf-telegram-devbot/helper'
import { type Context } from 'gcf-telegram-devbot/types'
import * as _ from 'lodash-es'
import { versionCmd } from './version'

export type CmdContext = Context<{ text: string, cmdArg: string[] }>

const cmds: Record<string, MiddlewareComposeFn<CmdContext>> = {
  version: versionCmd,
}

/** Dispatches `/cmd` and `/cmd@BotName` to the matching handler; unknown commands pass to next. */
export const cmdHandler: MiddlewareComposeFn<Context<{ text: string }>> = async (ctx, next) => {
  const text = _.trim(ctx.text)
  if (text.length >= 1000) return await next() // pass to next middleware
  const match = text.match(/^\/(\w+)(?:@\w+)?(?:\s+(.+))?$/s)
  if (_.isNil(match)) return await next() // not a command

  if (!_.has(cmds, match[1])) return await next() // unknown command
  const cmd = cmds[match[1]]

  const cmdArg = _.filter((match[2] ?? '').split(/\s+/))
  return await cmd({ ...ctx, cmdArg }, next)
}
