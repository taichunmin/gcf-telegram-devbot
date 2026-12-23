import { createApiQueryCmd } from '../apiQuery'

/** https://core.telegram.org/bots/api#getuserchatboosts */
export const getUserChatBoostsCmd = createApiQueryCmd('getUserChatBoosts', async (api, params) => await api.getUserChatBoosts(params), ['chat_id', 'user_id'])
