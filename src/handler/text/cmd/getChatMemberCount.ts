import { createApiQueryCmd } from '../apiQuery'

/** https://core.telegram.org/bots/api#getchatmembercount */
export const getChatMemberCountCmd = createApiQueryCmd('getChatMemberCount', async (api, params) => await api.getChatMemberCount(params), ['chat_id'])
