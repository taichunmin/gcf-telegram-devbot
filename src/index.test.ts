import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { main } from './index'
import { logger } from './logger'

const TOKEN = '123456:ABC_def-123'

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
function echoReply (body: unknown): Record<string, string> {
  return { text: ['**>```json', JSON.stringify(body, null, 2), '```||'].join('\n'), parse_mode: 'MarkdownV2' }
}

function sentRequests (fetchMock: ReturnType<typeof vi.fn>): Array<{ url: string, body: Record<string, string> }> {
  return fetchMock.mock.calls.map(([url, init]: any[]) => ({
    url: String(url),
    body: Object.fromEntries(new URLSearchParams(init.body.toString())),
  }))
}

const chat = { id: 42, type: 'private' }
const replyTo10 = JSON.stringify({ message_id: 10, allow_sending_without_reply: true })

describe('main', () => {
  let fetchMock: ReturnType<typeof vi.fn>

  beforeEach(() => {
    fetchMock = vi.fn(async () => telegramOk())
    vi.stubGlobal('fetch', fetchMock)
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
      body: { chat_id: '42', ...echoReply(body), reply_parameters: replyTo10 },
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
      body: { chat_id: '42', ...echoReply(body), reply_parameters: replyTo10 },
    }])
    expect(res.status).toHaveBeenCalledWith(200)
  })

  test('sends a Custom Reply without quoting the Incoming Message', async () => {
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
      body: { chat_id: '42', ...echoReply(body), reply_parameters: replyTo10 },
    }])
  })

  test('replies to migrate_to_chat_id when present', async () => {
    const body = { update_id: 1, message: { message_id: 10, chat, migrate_to_chat_id: -100123 } }
    const { req, res } = createReqRes(body)
    await main(req, res)
    expect(sentRequests(fetchMock)).toEqual([{
      url: `https://api.telegram.org/bot${TOKEN}/sendMessage`,
      body: { chat_id: '-100123', ...echoReply(body) },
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

  test('sends a Custom Reply to its own chat_id when given', async () => {
    const text = "{ text: 'hi', chat_id: -100999 }"
    const { req, res } = createReqRes({ update_id: 1, message: { message_id: 10, chat, text } })
    await main(req, res)
    expect(sentRequests(fetchMock)).toEqual([{
      url: `https://api.telegram.org/bot${TOKEN}/sendMessage`,
      body: { chat_id: '-100999', text: 'hi' },
    }])
    expect(res.status).toHaveBeenCalledWith(200)
  })

  test('sends a Custom Reply to migrate_to_chat_id when present', async () => {
    const message = { message_id: 10, chat, migrate_to_chat_id: -100123, text: "{ text: 'hi' }" }
    const { req, res } = createReqRes({ update_id: 1, message })
    await main(req, res)
    expect(sentRequests(fetchMock)).toEqual([{
      url: `https://api.telegram.org/bot${TOKEN}/sendMessage`,
      body: { chat_id: '-100123', text: 'hi' },
    }])
  })

  test('fills in the chat id when a Custom Reply has a null chat_id', async () => {
    const text = "{ text: 'hi', chat_id: null }"
    const { req, res } = createReqRes({ update_id: 1, message: { message_id: 10, chat, text } })
    await main(req, res)
    expect(sentRequests(fetchMock)).toEqual([{
      url: `https://api.telegram.org/bot${TOKEN}/sendMessage`,
      body: { chat_id: '42', text: 'hi' },
    }])
  })

  test.each(['1.5', '{}'])('sends the error message when Telegram rejects chat_id %s', async chatId => {
    fetchMock.mockImplementationOnce(async () => telegramErr(400, 'Bad Request: chat not found'))
    const text = `{ text: 'hi', chat_id: ${chatId} }`
    const { req, res } = createReqRes({ update_id: 1, message: { message_id: 10, chat, text } })
    await main(req, res)
    const requests = sentRequests(fetchMock)
    expect(requests).toHaveLength(2)
    expect(requests[0].body).toEqual({ chat_id: chatId, text: 'hi' })
    expect(requests[1].body).toEqual({ chat_id: '42', text: 'Custom Reply failed: 400: Bad Request: chat not found', reply_parameters: replyTo10 })
    expect(res.status).toHaveBeenCalledWith(200)
  })

  test('keeps the reply_parameters given by a Custom Reply', async () => {
    const text = "{ text: 'hi', reply_parameters: { message_id: 7 } }"
    const { req, res } = createReqRes({ update_id: 1, message: { message_id: 10, chat, text } })
    await main(req, res)
    expect(sentRequests(fetchMock)).toEqual([{
      url: `https://api.telegram.org/bot${TOKEN}/sendMessage`,
      body: { chat_id: '42', text: 'hi', reply_parameters: JSON.stringify({ message_id: 7 }) },
    }])
  })

  test('sends an Echo Reply for a message without text', async () => {
    const body = { update_id: 1, message: { message_id: 10, chat, sticker: { file_id: 'x' } } }
    const { req, res } = createReqRes(body)
    await main(req, res)
    expect(sentRequests(fetchMock)).toEqual([{
      url: `https://api.telegram.org/bot${TOKEN}/sendMessage`,
      body: { chat_id: '42', ...echoReply(body), reply_parameters: replyTo10 },
    }])
  })

  test.each([
    ['an Echo Reply', 'hello'],
    ['a Custom Reply', "{ text: 'hi' }"],
  ])('responds 200 without sending %s when the Incoming Message has no chat', async (_name, text) => {
    const { req, res } = createReqRes({ update_id: 1, message: { message_id: 10, text } })
    await main(req, res)
    expect(fetchMock).not.toHaveBeenCalled()
    expect(res.status).toHaveBeenCalledWith(200)
    expect(res.send).toHaveBeenCalledWith('OK')
  })

  test('sends the error message when Telegram rejects a Custom Reply', async () => {
    fetchMock
      .mockImplementationOnce(async () => telegramErr(400, 'Bad Request: message text is empty'))
      .mockImplementationOnce(async () => telegramOk())
    const { req, res } = createReqRes({ update_id: 1, message: { message_id: 10, chat, text: "{ text: '' }" } })
    await main(req, res)
    expect(sentRequests(fetchMock)[1]).toEqual({
      url: `https://api.telegram.org/bot${TOKEN}/sendMessage`,
      body: { chat_id: '42', text: 'Custom Reply failed: 400: Bad Request: message text is empty', reply_parameters: replyTo10 },
    })
    expect(res.status).toHaveBeenCalledWith(200)
  })

  test('attaches the replyMessage and sendMessage params to the error', async () => {
    const errorSpy = vi.spyOn(logger, 'error')
    fetchMock.mockImplementation(async () => telegramErr(400, 'Bad Request: message is too long'))
    const body = { update_id: 1, message: { message_id: 10, chat, text: 'hello' } }
    const { req, res } = createReqRes(body)
    await main(req, res)
    expect(res.status).toHaveBeenCalledWith(400)
    const [{ err }] = errorSpy.mock.calls[0] as any
    expect(err.data).toEqual({
      replyMessage: { params: echoReply(body) },
      sendMessage: { params: { ...echoReply(body), chat_id: 42, reply_parameters: JSON.parse(replyTo10) } },
    })
  })

  test('attaches only the sendMessage params when a Custom Reply fails', async () => {
    const errorSpy = vi.spyOn(logger, 'error')
    fetchMock.mockImplementation(async () => { throw new TypeError('fetch failed') })
    const { req, res } = createReqRes({ update_id: 1, message: { message_id: 10, chat, text: "{ text: 'hi' }" } })
    await main(req, res)
    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(res.status).toHaveBeenCalledWith(500)
    const [{ err }] = errorSpy.mock.calls[0] as any
    expect(err.data).toEqual({ sendMessage: { params: { text: 'hi' } } })
  })

  test('sends an API Query result that is too long as a JSON file', async () => {
    const result = { gifts: ['x'.repeat(40000)] }
    fetchMock.mockImplementationOnce(async () => telegramOk(result))
    const { req, res } = createReqRes({ update_id: 1, message: { message_id: 10, chat, text: '/getAvailableGifts' } })
    await main(req, res)
    expect(fetchMock).toHaveBeenCalledTimes(2)
    const [url, init] = fetchMock.mock.calls[1]
    expect(String(url)).toBe(`https://api.telegram.org/bot${TOKEN}/sendDocument`)
    const form = await new Response(init.body, { headers: init.headers }).formData()
    expect(form.get('chat_id')).toBe('42')
    expect(form.get('reply_parameters')).toBe(replyTo10)
    const file = form.get('document') as File
    expect(file.name).toBe('42_10.json')
    expect(JSON.parse(await file.text())).toEqual(result)
    expect(res.status).toHaveBeenCalledWith(200)
  })

  test('sends an API Query result that is too long for a message as a Rich Message', async () => {
    const result = { gifts: ['x'.repeat(5000)] }
    fetchMock.mockImplementationOnce(async () => telegramOk(result))
    const { req, res } = createReqRes({ update_id: 1, message: { message_id: 10, chat, text: '/getAvailableGifts' } })
    await main(req, res)
    const requests = sentRequests(fetchMock)
    expect(requests).toHaveLength(2)
    expect(requests[1].url).toBe(`https://api.telegram.org/bot${TOKEN}/sendRichMessage`)
    expect(requests[1].body).toEqual({ chat_id: '42', reply_parameters: replyTo10, rich_message: expect.any(String) })
    expect(JSON.parse(requests[1].body.rich_message).blocks[0].blocks[0].text).toBe(JSON.stringify(result, null, 2))
    expect(res.status).toHaveBeenCalledWith(200)
  })

  test('sends a Custom Reply as a Rich Message', async () => {
    const text = "{ rich_message: { markdown: '# hi' } }"
    const { req, res } = createReqRes({ update_id: 1, message: { message_id: 10, chat, text } })
    await main(req, res)
    expect(sentRequests(fetchMock)).toEqual([{
      url: `https://api.telegram.org/bot${TOKEN}/sendRichMessage`,
      body: { chat_id: '42', rich_message: JSON.stringify({ markdown: '# hi' }) },
    }])
    expect(res.status).toHaveBeenCalledWith(200)
  })

  test('sends the error message when Telegram rejects an API Query', async () => {
    fetchMock.mockImplementationOnce(async () => telegramErr(400, 'Bad Request: chat not found'))
    const { req, res } = createReqRes({ update_id: 1, message: { message_id: 10, chat, text: '/getChat { chat_id: 1 }' } })
    await main(req, res)
    const requests = sentRequests(fetchMock)
    expect(requests).toHaveLength(2)
    expect(requests[0]).toEqual({ url: `https://api.telegram.org/bot${TOKEN}/getChat`, body: { chat_id: '1' } })
    expect(requests[1].body).toEqual({ chat_id: '42', text: 'getChat failed: 400: Bad Request: chat not found', reply_parameters: replyTo10 })
    expect(res.status).toHaveBeenCalledWith(200)
  })

  test('checks the bot username of an addressed Command, calling getMe only once', async () => {
    const token = '777:own-username-cache'
    fetchMock.mockImplementation(async url => telegramOk(String(url).endsWith('/getMe') ? { id: 777, username: 'DevBot' } : { message_id: 1 }))
    const send = async (text: string): Promise<any> => {
      const { req, res } = createReqRes({ update_id: 1, message: { message_id: 10, chat, text } }, `/${token}`)
      await main(req, res)
      expect(res.status).toHaveBeenCalledWith(200)
    }
    await send('/version@OtherBot')
    await send('/version@DevBot')
    const requests = sentRequests(fetchMock)
    expect(requests.map(({ url }) => url.split('/').at(-1))).toEqual(['getMe', 'sendMessage', 'sendMessage'])
    expect(requests[1].body.text).toContain('"text": "/version@OtherBot"')
    expect(requests[2].body.text).toMatch(/^GITHUB_SHA: /)
  })

  test('attaches the replyDocument params to the error', async () => {
    const errorSpy = vi.spyOn(logger, 'error')
    fetchMock
      .mockImplementationOnce(async () => telegramOk(['x'.repeat(40000)]))
      .mockImplementationOnce(async () => telegramErr(403, 'Forbidden: bot was blocked by the user'))
    const { req, res } = createReqRes({ update_id: 1, message: { message_id: 10, chat, text: '/getAvailableGifts' } })
    await main(req, res)
    expect(res.status).toHaveBeenCalledWith(403)
    const [{ err }] = errorSpy.mock.calls[0] as any
    expect(err.data).toHaveProperty('replyDocument.params.document')
  })

  test('responds 500 when the request to Telegram fails', async () => {
    fetchMock.mockImplementation(async () => { throw new TypeError('fetch failed') })
    const { req, res } = createReqRes({ update_id: 1, message: { message_id: 10, chat, text: 'hello' } })
    await main(req, res)
    expect(res.status).toHaveBeenCalledWith(500)
  })
})
