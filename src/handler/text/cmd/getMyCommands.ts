import { createApiQueryCmd } from '../apiQuery'

/** https://core.telegram.org/bots/api#getmycommands */
export const getMyCommandsCmd = createApiQueryCmd('getMyCommands', async (api, params) => await api.getMyCommands(params))
