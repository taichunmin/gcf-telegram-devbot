import { createApiQueryCmd } from '../helper'

/** https://core.telegram.org/bots/api#getmydescription */
export const getMyDescriptionCmd = createApiQueryCmd('getMyDescription', async (api, params) => await api.getMyDescription(params))
