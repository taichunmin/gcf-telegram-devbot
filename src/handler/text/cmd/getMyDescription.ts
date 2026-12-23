import { createApiQueryCmd } from '../apiQuery'

/** https://core.telegram.org/bots/api#getmydescription */
export const getMyDescriptionCmd = createApiQueryCmd('getMyDescription', async (api, params) => await api.getMyDescription(params))
