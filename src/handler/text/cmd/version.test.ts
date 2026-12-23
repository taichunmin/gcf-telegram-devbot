import { createCtx, createNext } from 'gcf-telegram-devbot/testHelper'
import { afterEach, describe, expect, test, vi } from 'vitest'
import { versionCmd } from './version'

describe('versionCmd', () => {
  afterEach(() => {
    vi.unstubAllEnvs()
  })

  test('replies with GITHUB_SHA', async () => {
    vi.stubEnv('GITHUB_SHA', 'abc123')
    const ctx = createCtx({ text: '/version', cmdText: '' })
    await versionCmd(ctx, createNext())
    expect(ctx.replyMessage).toHaveBeenCalledWith('GITHUB_SHA: abc123')
  })

  test('replies unknown when GITHUB_SHA is not set', async () => {
    vi.stubEnv('GITHUB_SHA', undefined)
    const ctx = createCtx({ text: '/version', cmdText: '' })
    await versionCmd(ctx, createNext())
    expect(ctx.replyMessage).toHaveBeenCalledWith('GITHUB_SHA: unknown')
  })
})
