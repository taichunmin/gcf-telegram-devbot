import type { HttpFunction, Request } from '@google-cloud/functions-framework'
import type { Api, Message, SendDocumentParams, SendMessageParams, SendRichMessageParams, Update } from 'node-telegram-bot-api'
import type { SetOptional, SetRequired, UnionToIntersection } from 'type-fest'

/** Every Update field as optional except `update_id`, so `update?.message` type-checks. */
export type AnyUpdate = SetRequired<Partial<UnionToIntersection<Update>>, 'update_id'>

/** `sendMessage` params whose `chat_id` may be omitted. */
export type CtxSendMessageParams = SetOptional<SendMessageParams, 'chat_id'>

/** `sendRichMessage` params whose `chat_id` may be omitted. */
export type CtxSendRichMessageParams = SetOptional<SendRichMessageParams, 'chat_id'>

/** `sendDocument` params whose `chat_id` may be omitted. */
export type CtxSendDocumentParams = SetOptional<SendDocumentParams, 'chat_id'>

/** Per-request state, logged under `untrusted` for debugging. */
interface BaseContext {
  req: Request
  res: Parameters<HttpFunction>[1]
  /** Set once the Bot Token in the path has been validated. */
  api?: Api
  /** The Incoming Message: the Update's `edited_message` or `message`, if any. */
  message?: Message
  /**
   * Send a message to the Incoming Message's chat. A string is sent as `text`;
   * an object without `chat_id` gets the Incoming Message's chat id filled in.
   * Resolves `undefined` without sending when no chat id can be found.
   */
  sendMessage: (params: CtxSendMessageParams | string) => Promise<Message | undefined>
  /** Like `sendMessage`, but sends a rich message. */
  sendRichMessage: (params: CtxSendRichMessageParams) => Promise<Message | undefined>
  /**
   * Like `sendMessage`, but quotes the Incoming Message by default.
   * No quote is added when the message goes to another chat, and a given `reply_parameters` is kept.
   */
  replyMessage: (params: CtxSendMessageParams | string) => Promise<Message | undefined>
  /** Like `replyMessage`, but sends a rich message. */
  replyRichMessage: (params: CtxSendRichMessageParams) => Promise<Message | undefined>
  /** Like `replyMessage`, but sends a file. */
  replyDocument: (params: CtxSendDocumentParams) => Promise<Message | undefined>
  /** This bot's username without `@`; calls `getMe` the first time and caches the answer. */
  getBotUsername: () => Promise<string | undefined>
}

/** `BaseContext` plus the fields `T` that an outer middleware adds, e.g. `Context<{ text: string }>`. */
export type Context<T extends object = Record<never, never>> = BaseContext & T

export class HttpError extends Error {
  constructor (readonly status: number, message: string) {
    super(message)
    this.name = 'HttpError'
  }
}
