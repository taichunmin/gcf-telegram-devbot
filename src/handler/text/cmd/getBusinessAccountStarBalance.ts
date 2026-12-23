import { createApiQueryCmd } from '../apiQuery'

/** https://core.telegram.org/bots/api#getbusinessaccountstarbalance */
export const getBusinessAccountStarBalanceCmd = createApiQueryCmd('getBusinessAccountStarBalance', async (api, params) => await api.getBusinessAccountStarBalance(params))
