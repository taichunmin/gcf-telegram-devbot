import { createApiQueryCmd } from '../apiQuery'

/** https://core.telegram.org/bots/api#getavailablegifts */
export const getAvailableGiftsCmd = createApiQueryCmd('getAvailableGifts', async api => await api.getAvailableGifts())
