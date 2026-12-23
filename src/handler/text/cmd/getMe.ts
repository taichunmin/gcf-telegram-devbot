import { createApiQueryCmd } from '../helper'

/** https://core.telegram.org/bots/api#getme */
export const getMeCmd = createApiQueryCmd('getMe', async api => await api.getMe())
