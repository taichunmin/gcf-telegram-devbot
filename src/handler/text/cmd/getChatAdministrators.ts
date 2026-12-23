import { createApiQueryCmd } from '../apiQuery'

/** https://core.telegram.org/bots/api#getchatadministrators */
export const getChatAdministratorsCmd = createApiQueryCmd('getChatAdministrators', async (api, params) => await api.getChatAdministrators(params), ['chat_id'])
