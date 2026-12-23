import { createApiQueryCmd } from '../apiQuery'

/** https://core.telegram.org/bots/api#getchatgifts */
export const getChatGiftsCmd = createApiQueryCmd('getChatGifts', async (api, params) => await api.getChatGifts(params), ['chat_id'])
