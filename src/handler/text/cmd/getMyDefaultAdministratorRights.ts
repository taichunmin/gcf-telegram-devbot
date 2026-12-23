import { createApiQueryCmd } from '../apiQuery'

/** https://core.telegram.org/bots/api#getmydefaultadministratorrights */
export const getMyDefaultAdministratorRightsCmd = createApiQueryCmd('getMyDefaultAdministratorRights', async (api, params) => await api.getMyDefaultAdministratorRights(params))
