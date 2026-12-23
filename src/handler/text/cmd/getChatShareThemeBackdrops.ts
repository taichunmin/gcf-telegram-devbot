import { createApiQueryCmd } from '../helper'

/** https://core.telegram.org/bots/api#getchatsharethemebackdrops */
export const getChatShareThemeBackdropsCmd = createApiQueryCmd('getChatShareThemeBackdrops', async api => await api.getChatShareThemeBackdrops())
