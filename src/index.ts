import type { HttpFunction } from '@google-cloud/functions-framework'
import { echoReplyHandler } from 'gcf-telegram-devbot/handler/echoReply'
import { textMessageHandler } from 'gcf-telegram-devbot/handler/text'
import { type ComposedMiddleware, middlewareCompose } from 'gcf-telegram-devbot/helper'
import { logger } from 'gcf-telegram-devbot/logger'
import { HttpError, type AnyUpdate, type Context } from 'gcf-telegram-devbot/types'
import * as _ from 'lodash-es'
import { Api, TelegramApiError, type SendMessageParams } from 'node-telegram-bot-api'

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
    ctx.replyMessage = createCtxReplyMessageFn(ctx)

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

function createCtxSendMessageFn (ctx: Context): Context['sendMessage'] {
  return async params => {
    try {
      if (_.isNil(ctx.api)) throw new HttpError(500, 'API client not initialized')

      const normalized = _.isString(params) ? { text: params } : params
      const chatId = normalized.chat_id ?? ctx.message?.migrate_to_chat_id ?? ctx.message?.chat?.id
      if (_.isNil(chatId)) {
        logger.warn({ untrusted: { params } }, 'chatId not found, skip sendMessage')
        return
      }
      return await ctx.api.sendMessage({ ...normalized, chat_id: chatId } as SendMessageParams)
    } catch (err) {
      _.set(err, 'data.sendMessage', { params })
      throw err
    }
  }
}

function createCtxReplyMessageFn (ctx: Context): Context['replyMessage'] {
  return async params => {
    try {
      if (_.isNil(ctx.api)) throw new HttpError(500, 'API client not initialized')

      const normalized = _.isString(params) ? { text: params } : params
      const chatId = normalized.chat_id ?? ctx.message?.migrate_to_chat_id ?? ctx.message?.chat?.id
      if (_.isNil(chatId)) {
        logger.warn({ untrusted: { params } }, 'chatId not found, skip replyMessage')
        return
      }
      // Quote the Incoming Message by default, unless the reply goes to another chat
      const messageId = ctx.message?.message_id
      const replyParameters = (!_.isNil(messageId) && chatId === ctx.message?.chat?.id)
        ? { message_id: messageId, allow_sending_without_reply: true }
        : undefined
      return await ctx.sendMessage({
        reply_parameters: replyParameters,
        ...normalized,
        chat_id: chatId,
      })
    } catch (err) {
      _.set(err, 'data.replyMessage', { params })
      throw err
    }
  }
}

function getStatus (err: any): number {
  if (err instanceof TelegramApiError) return err.errorCode
  return err?.status ?? 500
}
