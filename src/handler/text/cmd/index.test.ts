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
    ['/VERSION'],
    ['/version@devbot'],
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
    ['a command for another bot', '/version@OtherBot'],
    ['a name followed by other punctuation', '/version-1'],
    ['an Object.prototype key', '/constructor'],
    ['text of 1000 chars or more', `/version ${'a'.repeat(1000)}`],
  ])('passes %s to next', async (_name, text) => {
    const ctx = createCtx({ text })
    const next = createNext()
    await cmdHandler(ctx, next)
    expect(next).toHaveBeenCalledTimes(1)
    expect(ctx.replyMessage).not.toHaveBeenCalled()
  })

  test.each([
    ['getMe', []],
    ['getChat', [{ chat_id: 42 }]],
    ['getChatAdministrators', [{ chat_id: 42 }]],
    ['getChatMemberCount', [{ chat_id: 42 }]],
    ['getChatMember', [{ chat_id: 42, user_id: 7 }]],
    ['getChatShareThemeBackdrops', []],
    ['getUserPersonalChatMessages', [{ user_id: 7 }]],
    ['getForumTopicIconStickers', []],
    ['getUserChatBoosts', [{ chat_id: 42, user_id: 7 }]],
    ['getBusinessConnection', [{}]],
    ['getManagedBotAccessSettings', [{ user_id: 7 }]],
    ['getMyCommands', [{}]],
    ['getMyName', [{}]],
    ['getMyDescription', [{}]],
    ['getMyShortDescription', [{}]],
    ['getChatMenuButton', [{}]],
    ['getMyDefaultAdministratorRights', [{}]],
    ['getAvailableGifts', []],
    ['getBusinessAccountStarBalance', [{}]],
    ['getBusinessAccountGifts', [{}]],
    ['getUserGifts', [{ user_id: 7 }]],
    ['getChatGifts', [{ chat_id: 42 }]],
    ['getUniqueGift', [{}]],
  ])('dispatches /%s to the Bot API method', async (method, expected) => {
    const api = { [method]: vi.fn(async () => ({ ok: method })) }
    const message = { message_id: 1, chat: { id: 42 }, from: { id: 7 } }
    for (const name of [method, method.toLowerCase()]) {
      const ctx = createCtx({ text: `/${name}`, api, message })
      const next = createNext()
      await cmdHandler(ctx, next)
      expect(api[method]).toHaveBeenLastCalledWith(...expected)
      expect(ctx.replyMessage).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ text: expect.stringContaining(`"ok": "${method}"`) }))
      expect(next).not.toHaveBeenCalled()
    }
    expect(api[method]).toHaveBeenCalledTimes(2)
  })

  test.each(['/getChat{ chat_id: 1 }', '/getChat@DevBot{ chat_id: 1 }'])('accepts params without a space: %s', async text => {
    const api = { getChat: vi.fn(async () => ({})) }
    await cmdHandler(createCtx({ text, api }), createNext())
    expect(api.getChat).toHaveBeenCalledWith({ chat_id: 1 })
  })

  test.each(['/version', '/unknown@DevBot'])('does not look up the bot username for %s', async text => {
    const ctx = createCtx({ text })
    await cmdHandler(ctx, createNext())
    expect(ctx.getBotUsername).not.toHaveBeenCalled()
  })

  test('keeps whitespace inside the argument', async () => {
    const api = { getUniqueGift: vi.fn(async () => ({})) }
    await cmdHandler(createCtx({ text: "/getUniqueGift@DevBot {\n name: 'a  b' }", api }), createNext())
    expect(api.getUniqueGift).toHaveBeenCalledWith({ name: 'a  b' })
  })
})
