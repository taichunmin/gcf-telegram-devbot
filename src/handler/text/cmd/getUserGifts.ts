import { createApiQueryCmd } from '../apiQuery'

/** https://core.telegram.org/bots/api#getusergifts */
export const getUserGiftsCmd = createApiQueryCmd('getUserGifts', async (api, params) => await api.getUserGifts(params), ['user_id'])
