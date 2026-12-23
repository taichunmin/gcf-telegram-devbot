import { type MiddlewareComposeFn } from 'gcf-telegram-devbot/helper'
import { replyJson } from 'gcf-telegram-devbot/jsonReply'
import { logger } from 'gcf-telegram-devbot/logger'
import { HttpError } from 'gcf-telegram-devbot/types'
import JSON5 from 'json5'
import * as _ from 'lodash-es'
import { TelegramBotError, type Api } from 'node-telegram-bot-api'
import { type CmdContext } from './cmd'

/** Params that can be filled in from the Incoming Message. */
type DefaultParam = 'chat_id' | 'user_id'

/** Resolves `undefined` when the argument is not a JSON5 object; no argument means no params. */
function parseParams (text: string): Record<string, any> | undefined {
  if (text === '') return {}
  try {
    const parsed: unknown = JSON5.parse(text)
    return _.isPlainObject(parsed) ? parsed as Record<string, any> : undefined
  } catch {
    return undefined
  }
}

/**
 * Creates the Command of an API Query: calls a read-only Bot API method and replies with its result as JSON.
 * `params` is user input passed on unchecked, so that Telegram's own error message is what the user sees.
 * @param call must call `method`: `api` only has that one, so a mismatch does not type-check
 * @param defaults required params to fill in from the Incoming Message when omitted
 */
export function createApiQueryCmd<M extends keyof Api & string> (
  method: M,
  call: (api: Pick<Api, M>, params: any) => Promise<unknown>,
  defaults: DefaultParam[] = [],
): MiddlewareComposeFn<CmdContext> {
  return async ctx => {
    if (_.isNil(ctx.api)) throw new HttpError(500, 'API client not initialized')

    const params = parseParams(ctx.cmdText)
    if (_.isNil(params)) {
      await ctx.replyMessage(`${method} failed: params must be a JSON5 object, e.g. /${method} { key: 'value' }`)
      return
    }
    if (_.includes(defaults, 'chat_id')) params.chat_id ??= ctx.message?.chat?.id
    if (_.includes(defaults, 'user_id')) params.user_id ??= ctx.message?.from?.id

    let result: unknown
    try {
      result = await call(ctx.api, params)
    } catch (err) {
      _.set(err, 'data.apiQuery', { method, params })
      // rejected by Telegram, network error or timeout; its message never contains the Bot Token
      if (!(err instanceof TelegramBotError)) throw err
      logger.warn({ err }, `${method} failed`)
      await ctx.replyMessage(`${method} failed: ${err.message}`)
      return
    }

    await replyJson(ctx, result)
  }
}
