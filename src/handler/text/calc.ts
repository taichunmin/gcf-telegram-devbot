import { type MiddlewareComposeFn } from 'gcf-telegram-devbot/helper'
import { type Context } from 'gcf-telegram-devbot/types'
import * as _ from 'lodash-es'
import nstr from 'nstr'

/** Letters are limited to hex digits and the `0x`/`0o`/`0b`/BigInt markers, so no identifier can resolve to anything. */
const NOT_ARITHMETIC = /[^0-9!.()*/&%^+<>|~A-Fa-fnoOxX -]/

function evaluate (text: string): unknown {
  return new Function(`return ${text}`)() // eslint-disable-line no-new-func
}

/** Calculation: replies with the result of an arithmetic expression; anything else passes to next. */
export const calcHandler: MiddlewareComposeFn<Context<{ text: string }>> = async (ctx, next) => {
  const text = _.trim(ctx.text)
  if (text === '' || NOT_ARITHMETIC.test(text)) return await next() // not a Calculation

  let result: unknown
  try {
    result = evaluate(text)
  } catch {
    return await next() // failed to evaluate, not a Calculation
  }

  const lines: string[] = []
  if (typeof result === 'bigint') lines.push(result.toString())
  else if (typeof result === 'number') lines.push(...new Set([result.toString(), nstr(result)]))
  else return await next() // not a number or BigInt

  // Inside inline code, MarkdownV2 only requires escaping ` and \, which a number string never contains
  await ctx.replyMessage({ text: _.map(lines, line => `\`${line}\``).join('\n'), parse_mode: 'MarkdownV2' })
}
