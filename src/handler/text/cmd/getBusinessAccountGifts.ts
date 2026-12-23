import { createApiQueryCmd } from '../helper'

/** https://core.telegram.org/bots/api#getbusinessaccountgifts */
export const getBusinessAccountGiftsCmd = createApiQueryCmd('getBusinessAccountGifts', async (api, params) => await api.getBusinessAccountGifts(params))
