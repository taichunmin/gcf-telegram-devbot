import { createApiQueryCmd } from '../apiQuery'

/** https://core.telegram.org/bots/api#getchatmember */
export const getChatMemberCmd = createApiQueryCmd('getChatMember', async (api, params) => await api.getChatMember(params), ['chat_id', 'user_id'])
