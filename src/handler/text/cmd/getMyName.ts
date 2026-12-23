import { createApiQueryCmd } from '../apiQuery'

/** https://core.telegram.org/bots/api#getmyname */
export const getMyNameCmd = createApiQueryCmd('getMyName', async (api, params) => await api.getMyName(params))
