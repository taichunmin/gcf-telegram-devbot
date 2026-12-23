import { createApiQueryCmd } from '../helper'

/** https://core.telegram.org/bots/api#getbusinessconnection */
export const getBusinessConnectionCmd = createApiQueryCmd('getBusinessConnection', async (api, params) => await api.getBusinessConnection(params))
