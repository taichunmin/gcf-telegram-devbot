import { logger } from 'gcf-telegram-devbot/logger'
import { type Context } from 'gcf-telegram-devbot/types'
import { InputFile, TelegramApiError } from 'node-telegram-bot-api'

/** Telegram's limit on message text, counted in UTF-16 code units after entities are parsed. */
const MAX_TEXT_LENGTH = 4096

/** Telegram's limit on rich message text in characters; `length` never undercounts them. */
const MAX_RICH_TEXT_LENGTH = 32768

/** Inside a MarkdownV2 code block, only ` and \ must be escaped. */
function escapeCode (text: string): string {
  return text.replace(/[`\\]/g, '\\$&')
}

/** Resolves `false` when Telegram rejects the rich message as a bad request; other errors are thrown. */
async function tryReplyRichJson (ctx: Context, json: string): Promise<boolean> {
  try {
    await ctx.replyRichMessage({
      rich_message: {
        blocks: [{
          type: 'expandable_blockquote',
          blocks: [{ type: 'pre', text: json, language: 'json' }],
        }],
        skip_entity_detection: true,
      },
    })
    return true
  } catch (err) {
    if (!(err instanceof TelegramApiError) || err.errorCode !== 400) throw err
    logger.warn({ err }, 'JSON rich message rejected by Telegram, send a file instead')
    return false
  }
}

/**
 * Replies with `value` as indented JSON in the first form that works: a collapsed code block in a message,
 * the same in a rich message, or else a file named `<chat id>_<message id>.json` after the Incoming Message.
 */
export async function replyJson (ctx: Context, value: unknown): Promise<void> {
  const json = JSON.stringify(value, null, 2)
  // Markdown markers are not counted, so the visible length is the JSON itself
  if (json.length <= MAX_TEXT_LENGTH) {
    await ctx.replyMessage({
      text: ['**>```json', escapeCode(json), '```||'].join('\n'),
      parse_mode: 'MarkdownV2',
    })
    return
  }

  if (json.length <= MAX_RICH_TEXT_LENGTH && await tryReplyRichJson(ctx, json)) return

  const filename = `${ctx.message?.chat?.id}_${ctx.message?.message_id}.json`
  const contentType = 'application/json'
  const blob = new Blob([json], { type: contentType })
  await ctx.replyDocument({ document: new InputFile(blob, { filename, contentType }) })
}
