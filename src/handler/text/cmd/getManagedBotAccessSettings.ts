import { createApiQueryCmd } from '../apiQuery'

/** https://core.telegram.org/bots/api#getmanagedbotaccesssettings */
export const getManagedBotAccessSettingsCmd = createApiQueryCmd('getManagedBotAccessSettings', async (api, params) => await api.getManagedBotAccessSettings(params), ['user_id'])
