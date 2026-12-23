import { createApiQueryCmd } from '../helper'

/** https://core.telegram.org/bots/api#getuserpersonalchatmessages */
export const getUserPersonalChatMessagesCmd = createApiQueryCmd('getUserPersonalChatMessages', async (api, params) => await api.getUserPersonalChatMessages(params), ['user_id'])
