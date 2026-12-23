import { createApiQueryCmd } from '../apiQuery'

/** https://core.telegram.org/bots/api#getuniquegift */
export const getUniqueGiftCmd = createApiQueryCmd('getUniqueGift', async (api, params) => await api.getUniqueGift(params))
