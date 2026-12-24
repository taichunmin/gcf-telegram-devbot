import type { HttpFunction } from '@google-cloud/functions-framework'
import { echoReplyHandler } from 'gcf-telegram-devbot/handler/echoReply'
import { textMessageHandler } from 'gcf-telegram-devbot/handler/text'
import { type ComposedMiddleware, middlewareCompose } from 'gcf-telegram-devbot/helper'
import { logger } from 'gcf-telegram-devbot/logger'
import { HttpError, type AnyUpdate, type Context, type CtxSendDocumentParams, type CtxSendMessageParams, type CtxSendRichMessageParams } from 'gcf-telegram-devbot/types'
import * as _ from 'lodash-es'
import { Api, TelegramApiError, type Message, type ReplyParameters, type SendDocumentParams, type SendMessageParams, type SendRichMessageParams } from 'node-telegram-bot-api'

const handlers: ComposedMiddleware<Context> = middlewareCompose([
  textMessageHandler,
  echoReplyHandler, // must be the last handler
])

export const main: HttpFunction = async (req, res) => {
  const ctx = { req, res } as Context
  try {
    // Bot Token is carried in the webhook URL path
    const token = req.path.substring(1)
    if (!/^\d+:[a-zA-Z0-9_-]+$/.test(token)) throw new HttpError(401, 'wrong bot token')
    logger.info({ untrusted: ctx }, `Received webhook update, botId = ${token.replace(/:.*/, '')}`)

    // init api client
    ctx.api = new Api(token, { maxRetries: 0 })
    ctx.sendMessage = createCtxSendMessageFn(ctx)
    ctx.sendRichMessage = createCtxSendRichMessageFn(ctx)
    ctx.replyMessage = createCtxReplyMessageFn(ctx)
    ctx.replyRichMessage = createCtxReplyRichMessageFn(ctx)
    ctx.replyDocument = createCtxReplyDocumentFn(ctx)
    ctx.getBotUsername = createCtxGetBotUsernameFn(ctx, token)

    // Incoming Message: https://core.telegram.org/bots/api#update
    const update: AnyUpdate | undefined = req.body
    ctx.message = update?.edited_message ?? update?.message

    await handlers(ctx)

    res.status(200).send('OK')
  } catch (err) {
    logger.error({ err }, err.message)
    res.status(getStatus(err)).send(err.message)
  }
}

function getChatId (ctx: Context, params: { chat_id?: number | string }): number | string | undefined {
  return params.chat_id ?? ctx.message?.migrate_to_chat_id ?? ctx.message?.chat?.id
}

/** Quote the Incoming Message by default, unless the reply goes to another chat. */
function getReplyParameters (ctx: Context, chatId: number | string): ReplyParameters | undefined {
  const messageId = ctx.message?.message_id
  if (_.isNil(messageId) || chatId !== ctx.message?.chat?.id) return undefined
  return { message_id: messageId, allow_sending_without_reply: true }
}

/**
 * Shared by every `ctx` function that sends to a chat: finds the chat id, skips sending when there is none,
 * and attaches `params` to a thrown error as `data.<name>`. String params become `{ text }`.
 */
function createCtxSendFn<P extends { chat_id?: number | string }> (
  ctx: Context,
  name: string,
  send: (api: Api, params: P, chatId: number | string) => Promise<Message | undefined>,
): (params: P | string) => Promise<Message | undefined> {
  return async params => {
    try {
      if (_.isNil(ctx.api)) throw new HttpError(500, 'API client not initialized')

      const normalized = _.isString(params) ? { text: params } as unknown as P : params
      const chatId = getChatId(ctx, normalized)
      if (_.isNil(chatId)) {
        logger.warn({ untrusted: { params } }, `chatId not found, skip ${name}`)
        return
      }
      return await send(ctx.api, normalized, chatId)
    } catch (err) {
      _.set(err, ['data', name], { params })
      throw err
    }
  }
}

function createCtxSendMessageFn (ctx: Context): Context['sendMessage'] {
  return createCtxSendFn<CtxSendMessageParams>(ctx, 'sendMessage', async (api, params, chatId) => {
    return await api.sendMessage({ ...params, chat_id: chatId } as SendMessageParams)
  })
}

function createCtxSendRichMessageFn (ctx: Context): Context['sendRichMessage'] {
  return createCtxSendFn<CtxSendRichMessageParams>(ctx, 'sendRichMessage', async (api, params, chatId) => {
    return await api.sendRichMessage({ ...params, chat_id: chatId } as SendRichMessageParams)
  })
}

function createCtxReplyMessageFn (ctx: Context): Context['replyMessage'] {
  return createCtxSendFn<CtxSendMessageParams>(ctx, 'replyMessage', async (_api, params, chatId) => {
    return await ctx.sendMessage({ reply_parameters: getReplyParameters(ctx, chatId), ...params, chat_id: chatId })
  })
}

function createCtxReplyRichMessageFn (ctx: Context): Context['replyRichMessage'] {
  return createCtxSendFn<CtxSendRichMessageParams>(ctx, 'replyRichMessage', async (_api, params, chatId) => {
    return await ctx.sendRichMessage({ reply_parameters: getReplyParameters(ctx, chatId), ...params, chat_id: chatId })
  })
}

function createCtxReplyDocumentFn (ctx: Context): Context['replyDocument'] {
  return createCtxSendFn<CtxSendDocumentParams>(ctx, 'replyDocument', async (api, params, chatId) => {
    return await api.sendDocument({ reply_parameters: getReplyParameters(ctx, chatId), ...params, chat_id: chatId } as SendDocumentParams)
  })
}

/** Bot usernames by Bot Token, kept while the instance lives; a renamed bot needs a new instance. */
const botUsernames = new Map<string, string | undefined>()

function createCtxGetBotUsernameFn (ctx: Context, token: string): Context['getBotUsername'] {
  return async () => {
    if (_.isNil(ctx.api)) throw new HttpError(500, 'API client not initialized')
    if (!botUsernames.has(token)) botUsernames.set(token, (await ctx.api.getMe()).username)
    return botUsernames.get(token)
  }
}

function getStatus (err: any): number {
  if (err instanceof TelegramApiError) return err.errorCode
  return err?.status ?? 500
}
