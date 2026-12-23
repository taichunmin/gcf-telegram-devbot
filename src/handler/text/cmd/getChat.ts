import { createApiQueryCmd } from '../apiQuery'

/** https://core.telegram.org/bots/api#getchat */
export const getChatCmd = createApiQueryCmd('getChat', async (api, params) => await api.getChat(params), ['chat_id'])
