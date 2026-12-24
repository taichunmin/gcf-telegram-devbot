# Telegram DevBot

A webhook endpoint that lets Telegram bot developers inspect raw Updates, try out `sendMessage` and `sendRichMessage` payloads and run read-only Bot API methods by chatting with their own bot.

## Language

**Bot Token**:
The Telegram bot credential, carried in the webhook URL path; one deployment serves any number of bots.
_Avoid_: access token, API key

**Update**:
The JSON object Telegram POSTs to the webhook (Telegram's own term).

**Incoming Message**:
The message taken from an Update's `edited_message` or `message` field; other Update kinds have none.

**Echo Reply**:
A reply whose text is the whole Update serialized as JSON in a collapsed (expandable blockquote) code block, sent back to the Incoming Message's chat. An Update too long for a message is sent as a Rich Message with the same look, or as a JSON file when a Rich Message cannot hold it or Telegram rejects it.

**Custom Reply**:
A reply built from an Incoming Message whose text parses as JSON5 into an object with either a `text` or a `rich_message` field; that object is used as the `sendMessage` or `sendRichMessage` parameters respectively. An object with both fields is answered with an error message.
_Avoid_: JSON reply, command

**Rich Message**:
A message sent with `sendRichMessage`, built from structured blocks and allowed to be longer than an ordinary message (Telegram's own term).

**Command**:
An Incoming Message whose text starts with `/name` (optionally `/name@BotName`) followed by arguments. Names are case-insensitive, and only registered ones not addressed to another bot are handled; the registry is `cmds` in `src/handler/text/cmd/index.ts`, one file per Command in that folder.

**API Query**:
A Command named after a read-only Bot API method; its argument is a JSON5 object used as that method's parameters, and the reply is the method's result as JSON. Methods that change state or spend Stars are never API Queries, because anyone who can message the bot can run a Command.
_Avoid_: API call, API command

**Calculation**:
An Incoming Message whose text is a JavaScript arithmetic expression (a bare number such as `0x1F` counts) that evaluates to a number or BigInt; the reply is its result. Text that fails to evaluate, or evaluates to anything else, is not a Calculation.
_Avoid_: calc, math, eval

## Relationships

- An **Update** contains at most one **Incoming Message**
- Each **Incoming Message** produces exactly one reply: the first handler that accepts it replies, and the rest are skipped; the **Echo Reply** is the fallback. Handler order is the `middlewareCompose` list in `src/index.ts`, then in `src/handler/text/index.ts`
- An **Update** without an **Incoming Message** produces no reply
- An **API Query** that omits a required `chat_id` or `user_id` uses the **Incoming Message**'s chat or sender
- If Telegram rejects a **Custom Reply**, or an **API Query** fails for any reason including a network error, the error message is sent back instead
- An **Incoming Message** whose chat id cannot be found produces no reply; the webhook still responds 200 so Telegram does not resend

## Flagged ambiguities

- None yet.
