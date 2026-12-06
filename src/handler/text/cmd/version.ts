import { type MiddlewareComposeFn } from 'gcf-telegram-devbot/helper'
import { type CmdContext } from './index'

/** Replies with the git commit sha of the deployed build. */
export const versionCmd: MiddlewareComposeFn<CmdContext> = async (ctx) => {
  await ctx.replyMessage(`GITHUB_SHA: ${process.env.GITHUB_SHA ?? 'unknown'}`)
}
