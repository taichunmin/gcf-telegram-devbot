import { type Context } from 'gcf-telegram-devbot/types'
import { InputFile } from 'node-telegram-bot-api'

/** Telegram's limit on message text, counted in UTF-16 code units after entities are parsed. */
const MAX_TEXT_LENGTH = 4096

/** Inside a MarkdownV2 code block, only ` and \ must be escaped. */
function escapeCode (text: string): string {
  return text.replace(/[`\\]/g, '\\$&')
}

/**
 * Replies with `value` in the first form that fits in a message: indented JSON in a collapsed code block,
 * compact plain JSON, or else a file holding the indented JSON,
 * named `<chat id>_<message id>.json` after the Incoming Message.
 */
export async function replyJson (ctx: Context, value: unknown): Promise<void> {
  const pretty = JSON.stringify(value, null, 2)
  // Markdown markers are not counted, so the visible length is the JSON itself
  if (pretty.length <= MAX_TEXT_LENGTH) {
    await ctx.replyMessage({
      text: ['**>```json', escapeCode(pretty), '```||'].join('\n'),
      parse_mode: 'MarkdownV2',
    })
    return
  }

  const compact = JSON.stringify(value)
  if (compact.length <= MAX_TEXT_LENGTH) {
    await ctx.replyMessage(compact)
    return
  }

  const filename = `${ctx.message?.chat?.id}_${ctx.message?.message_id}.json`
  const contentType = 'application/json'
  const blob = new Blob([pretty], { type: contentType })
  await ctx.replyDocument({ document: new InputFile(blob, { filename, contentType }) })
}
