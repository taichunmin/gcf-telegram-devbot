import { createCtx, createNext } from 'gcf-telegram-devbot/testHelper'
import { afterEach, describe, expect, test, vi } from 'vitest'
import { cmdHandler } from './index'

describe('cmdHandler', () => {
  afterEach(() => {
    vi.unstubAllEnvs()
  })

  test.each([
    ['/version'],
    ['/version@DevBot'],
    ['  /version foo bar '],
  ])('dispatches %s to the version command', async (text) => {
    vi.stubEnv('GITHUB_SHA', 'abc123')
    const ctx = createCtx({ text })
    const next = createNext()
    await cmdHandler(ctx, next)
    expect(ctx.replyMessage).toHaveBeenCalledWith('GITHUB_SHA: abc123')
    expect(next).not.toHaveBeenCalled()
  })

  test.each([
    ['plain text', 'hello'],
    ['an unknown command', '/start'],
    ['a longer command', '/versions'],
    ['a command not at start', 'say /version'],
    ['an Object.prototype key', '/constructor'],
    ['text of 1000 chars or more', `/version ${'a'.repeat(1000)}`],
  ])('passes %s to next', async (_name, text) => {
    const ctx = createCtx({ text })
    const next = createNext()
    await cmdHandler(ctx, next)
    expect(next).toHaveBeenCalledTimes(1)
    expect(ctx.replyMessage).not.toHaveBeenCalled()
  })
})
