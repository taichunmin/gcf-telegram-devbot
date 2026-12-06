import type { HttpFunction } from '@google-cloud/functions-framework'
import JSON5 from 'json5'
import * as _ from 'lodash-es'
import { Api, TelegramApiError, type Message, type SendMessageParams, type Update } from 'node-telegram-bot-api'
import { errToJson } from './errToJson'

class HttpError extends Error {
  constructor (readonly status: number, message: string) {
    super(message)
    this.name = 'HttpError'
  }
}

function getStatus (err: any): number {
  if (err instanceof TelegramApiError) return err.errorCode
  return err?.status ?? 500
}

export const main: HttpFunction = async (req, res) => {
  try {
    console.log('req.body =', JSON.stringify(req.body))

    // Bot Token is carried in the webhook URL path
    const token = req.path.substring(1)
    if (!/^[a-zA-Z0-9:-]+$/.test(token)) throw new HttpError(401, 'wrong bot token')

    const update: Update | undefined = req.body

    // Incoming Message: https://core.telegram.org/bots/api#update
    let message: Message | undefined
    for (const k of ['edited_message', 'message'] as const) {
      if (_.hasIn(update, k)) {
        message = _.get(update, k) as Message | undefined
        break
      }
    }

    // Custom Reply: https://core.telegram.org/bots/api#message
    let response: Record<string, unknown> | string | undefined
    if (_.hasIn(message, 'text')) {
      try {
        const tmp = JSON5.parse(message!.text!)
        if (_.hasIn(tmp, 'text')) response = tmp
      } catch (err) {
        console.log(errToJson(err))
      }
    }

    // Echo Reply
    response ??= JSON.stringify(req.body)

    const chatId = message?.migrate_to_chat_id ?? message?.chat?.id
    if (!_.isNil(chatId)) {
      const api = new Api(token, { maxRetries: 0 })
      const params = _.isPlainObject(response)
        ? { chat_id: chatId, ...(response as object) }
        : { chat_id: chatId, text: response }
      const data = await api.sendMessage(params as SendMessageParams)
      console.log('sendMessage =', JSON.stringify(data))
    }

    res.status(200).send('OK')
  } catch (err) {
    console.log(errToJson(err))
    res.status(getStatus(err)).send(err.message)
  }
}
