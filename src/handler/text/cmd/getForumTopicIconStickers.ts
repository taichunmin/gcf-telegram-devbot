import { createApiQueryCmd } from '../helper'

/** https://core.telegram.org/bots/api#getforumtopiciconstickers */
export const getForumTopicIconStickersCmd = createApiQueryCmd('getForumTopicIconStickers', async api => await api.getForumTopicIconStickers())
