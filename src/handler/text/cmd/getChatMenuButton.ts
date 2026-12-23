import { createApiQueryCmd } from '../apiQuery'

/** https://core.telegram.org/bots/api#getchatmenubutton - `chat_id` is not filled in, because omitting it queries the bot's default menu button. */
export const getChatMenuButtonCmd = createApiQueryCmd('getChatMenuButton', async (api, params) => await api.getChatMenuButton(params))
