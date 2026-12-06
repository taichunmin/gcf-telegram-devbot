import { createCtx, createNext } from 'gcf-telegram-devbot/testHelper'
import { describe, expect, test } from 'vitest'
import { calcHandler } from './calc'

describe('calcHandler', () => {
  test.each([
    ['1 + 2', '`3`'],
    ['0x1F', '`31`'],
    ['0b1010 | 0o7', '`15`'],
    ['2 ** 10', '`1024`'],
    ['0.1 + 0.2', '`0.30000000000000004`\n`0.3`'],
    ['2n ** 64n', '`18446744073709551616`'],
    ['1 / 0', '`Infinity`'],
  ])('replies the result of %s', async (text, expected) => {
    const ctx = createCtx({ text })
    const next = createNext()
    await calcHandler(ctx, next)
    expect(ctx.replyMessage).toHaveBeenCalledWith({ text: expected, parse_mode: 'MarkdownV2' })
    expect(next).not.toHaveBeenCalled()
  })

  test.each([
    ['empty text', '  '],
    ['plain text', 'hello'],
    ['a command', '/version'],
    ['JSON5', '{ text: 1 }'],
    ['a syntax error', '1 +'],
    ['an unknown identifier', 'abc'],
    ['mixed BigInt and number', '1n + 1'],
    ['a boolean result', '1 < 2'],
  ])('passes %s to next', async (_name, text) => {
    const ctx = createCtx({ text })
    const next = createNext()
    await calcHandler(ctx, next)
    expect(next).toHaveBeenCalledTimes(1)
    expect(ctx.replyMessage).not.toHaveBeenCalled()
  })
})
