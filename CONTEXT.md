# Telegram DevBot

A webhook endpoint that lets Telegram bot developers inspect raw Updates and try out `sendMessage` payloads by chatting with their own bot.

## Language

**Bot Token**:
The Telegram bot credential, carried in the webhook URL path; one deployment serves any number of bots.
_Avoid_: access token, API key

**Update**:
The JSON object Telegram POSTs to the webhook (Telegram's own term).

**Incoming Message**:
The message taken from an Update's `edited_message` or `message` field; other Update kinds have none.

**Echo Reply**:
A reply whose text is the whole Update serialized as JSON in a collapsed (expandable blockquote) code block, sent back to the Incoming Message's chat.

**Custom Reply**:
A reply built from an Incoming Message whose text parses as JSON5 into an object with a `text` field; that object is used as the `sendMessage` parameters.
_Avoid_: JSON reply, command

**Command**:
An Incoming Message whose text starts with `/name` (optionally `/name@BotName`) followed by arguments. Only registered names are handled; the registry is `cmds` in `src/handler/text/cmd/index.ts`, one file per Command in that folder.

**Calculation**:
An Incoming Message whose text is a JavaScript arithmetic expression (a bare number such as `0x1F` counts) that evaluates to a number or BigInt; the reply is its result. Text that fails to evaluate, or evaluates to anything else, is not a Calculation.
_Avoid_: calc, math, eval

## Relationships

- An **Update** contains at most one **Incoming Message**
- Each **Incoming Message** produces exactly one reply: the first handler that accepts it replies, and the rest are skipped; the **Echo Reply** is the fallback. Handler order is the `middlewareCompose` list in `src/index.ts`, then in `src/handler/text/index.ts`
- An **Update** without an **Incoming Message** produces no reply
- If Telegram rejects a **Custom Reply**, the error message is sent back instead
- An **Incoming Message** whose chat id cannot be found produces no reply; the webhook still responds 200 so Telegram does not resend

## Flagged ambiguities

- None yet.
