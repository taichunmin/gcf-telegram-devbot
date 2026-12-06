import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { main } from './index'

const TOKEN = '123456:ABC-def'

function createReqRes (body: unknown, path = `/${TOKEN}`): { req: any, res: any } {
  const res: any = {}
  res.status = vi.fn(() => res)
  res.send = vi.fn(() => res)
  return { req: { path, body }, res }
}

function telegramOk (result: unknown = { message_id: 1 }): Response {
  return Response.json({ ok: true, result })
}

function telegramErr (errorCode: number, description: string): Response {
  return Response.json({ ok: false, error_code: errorCode, description }, { status: errorCode })
}

// node-telegram-bot-api sends urlencoded fields; structured fields are JSON strings
function sentRequests (fetchMock: ReturnType<typeof vi.fn>): Array<{ url: string, body: Record<string, string> }> {
  return fetchMock.mock.calls.map(([url, init]: any[]) => ({
    url: String(url),
    body: Object.fromEntries(new URLSearchParams(init.body.toString())),
  }))
}

const chat = { id: 42, type: 'private' }

describe('main', () => {
  let fetchMock: ReturnType<typeof vi.fn>

  beforeEach(() => {
    fetchMock = vi.fn(async () => telegramOk())
    vi.stubGlobal('fetch', fetchMock)
    vi.spyOn(console, 'log').mockImplementation(() => {})
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  test('rejects a malformed Bot Token with 401', async () => {
    const { req, res } = createReqRes({ update_id: 1 }, '/bad/token')
    await main(req, res)
    expect(res.status).toHaveBeenCalledWith(401)
    expect(res.send).toHaveBeenCalledWith('wrong bot token')
    expect(fetchMock).not.toHaveBeenCalled()
  })

  test('sends an Echo Reply for a plain text message', async () => {
    const body = { update_id: 1, message: { message_id: 10, chat, text: 'hello' } }
    const { req, res } = createReqRes(body)
    await main(req, res)
    expect(sentRequests(fetchMock)).toEqual([{
      url: `https://api.telegram.org/bot${TOKEN}/sendMessage`,
      body: { chat_id: '42', text: JSON.stringify(body) },
    }])
    expect(res.status).toHaveBeenCalledWith(200)
    expect(res.send).toHaveBeenCalledWith('OK')
  })

  test('treats edited_message as an Incoming Message', async () => {
    const body = { update_id: 1, edited_message: { message_id: 10, chat, text: 'edited' } }
    const { req, res } = createReqRes(body)
    await main(req, res)
    expect(sentRequests(fetchMock)).toEqual([{
      url: `https://api.telegram.org/bot${TOKEN}/sendMessage`,
      body: { chat_id: '42', text: JSON.stringify(body) },
    }])
    expect(res.status).toHaveBeenCalledWith(200)
  })

  test('sends a Custom Reply when the text is a JSON5 object with text', async () => {
    const text = "{ text: '*bold*', parse_mode: 'MarkdownV2', reply_markup: { inline_keyboard: [[{ text: 'A', callback_data: 'a' }]] } }"
    const { req, res } = createReqRes({ update_id: 1, message: { message_id: 10, chat, text } })
    await main(req, res)
    expect(sentRequests(fetchMock)).toEqual([{
      url: `https://api.telegram.org/bot${TOKEN}/sendMessage`,
      body: {
        chat_id: '42',
        text: '*bold*',
        parse_mode: 'MarkdownV2',
        reply_markup: JSON.stringify({ inline_keyboard: [[{ text: 'A', callback_data: 'a' }]] }),
      },
    }])
    expect(res.status).toHaveBeenCalledWith(200)
  })

  test('falls back to an Echo Reply when the JSON5 object has no text', async () => {
    const body = { update_id: 1, message: { message_id: 10, chat, text: '{ foo: 1 }' } }
    const { req, res } = createReqRes(body)
    await main(req, res)
    expect(sentRequests(fetchMock)).toEqual([{
      url: `https://api.telegram.org/bot${TOKEN}/sendMessage`,
      body: { chat_id: '42', text: JSON.stringify(body) },
    }])
  })

  test('replies to migrate_to_chat_id when present', async () => {
    const body = { update_id: 1, message: { message_id: 10, chat, migrate_to_chat_id: -100123 } }
    const { req, res } = createReqRes(body)
    await main(req, res)
    expect(sentRequests(fetchMock)).toEqual([{
      url: `https://api.telegram.org/bot${TOKEN}/sendMessage`,
      body: { chat_id: '-100123', text: JSON.stringify(body) },
    }])
  })

  test('sends nothing for an Update without an Incoming Message', async () => {
    const { req, res } = createReqRes({ update_id: 1, channel_post: { message_id: 10, chat, text: 'hi' } })
    await main(req, res)
    expect(fetchMock).not.toHaveBeenCalled()
    expect(res.status).toHaveBeenCalledWith(200)
    expect(res.send).toHaveBeenCalledWith('OK')
  })

  test('responds with the Telegram error code when sendMessage fails', async () => {
    fetchMock.mockImplementation(async () => telegramErr(400, 'Bad Request: message is too long'))
    const { req, res } = createReqRes({ update_id: 1, message: { message_id: 10, chat, text: 'hello' } })
    await main(req, res)
    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(res.status).toHaveBeenCalledWith(400)
  })

  test('does not retry a Telegram 5xx error', async () => {
    fetchMock.mockImplementation(async () => telegramErr(502, 'Bad Gateway'))
    const { req, res } = createReqRes({ update_id: 1, message: { message_id: 10, chat, text: 'hello' } })
    await main(req, res)
    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(res.status).toHaveBeenCalledWith(502)
  })
})
