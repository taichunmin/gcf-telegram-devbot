import { createApiQueryCmd } from '../apiQuery'

/** https://core.telegram.org/bots/api#getmyshortdescription */
export const getMyShortDescriptionCmd = createApiQueryCmd('getMyShortDescription', async (api, params) => await api.getMyShortDescription(params))
