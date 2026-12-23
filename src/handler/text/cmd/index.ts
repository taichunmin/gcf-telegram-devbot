import { type MiddlewareComposeFn } from 'gcf-telegram-devbot/helper'
import { type Context } from 'gcf-telegram-devbot/types'
import * as _ from 'lodash-es'
import { getAvailableGiftsCmd } from './getAvailableGifts'
import { getBusinessAccountGiftsCmd } from './getBusinessAccountGifts'
import { getBusinessAccountStarBalanceCmd } from './getBusinessAccountStarBalance'
import { getBusinessConnectionCmd } from './getBusinessConnection'
import { getChatCmd } from './getChat'
import { getChatAdministratorsCmd } from './getChatAdministrators'
import { getChatGiftsCmd } from './getChatGifts'
import { getChatMemberCmd } from './getChatMember'
import { getChatMemberCountCmd } from './getChatMemberCount'
import { getChatMenuButtonCmd } from './getChatMenuButton'
import { getChatShareThemeBackdropsCmd } from './getChatShareThemeBackdrops'
import { getForumTopicIconStickersCmd } from './getForumTopicIconStickers'
import { getManagedBotAccessSettingsCmd } from './getManagedBotAccessSettings'
import { getMeCmd } from './getMe'
import { getMyCommandsCmd } from './getMyCommands'
import { getMyDefaultAdministratorRightsCmd } from './getMyDefaultAdministratorRights'
import { getMyDescriptionCmd } from './getMyDescription'
import { getMyNameCmd } from './getMyName'
import { getMyShortDescriptionCmd } from './getMyShortDescription'
import { getUniqueGiftCmd } from './getUniqueGift'
import { getUserChatBoostsCmd } from './getUserChatBoosts'
import { getUserGiftsCmd } from './getUserGifts'
import { getUserPersonalChatMessagesCmd } from './getUserPersonalChatMessages'
import { versionCmd } from './version'

/** `cmdText` is the text after the Command name, trimmed. */
export type CmdContext = Context<{ text: string, cmdText: string }>

const cmds: Record<string, MiddlewareComposeFn<CmdContext>> = {
  getAvailableGifts: getAvailableGiftsCmd,
  getBusinessAccountGifts: getBusinessAccountGiftsCmd,
  getBusinessAccountStarBalance: getBusinessAccountStarBalanceCmd,
  getBusinessConnection: getBusinessConnectionCmd,
  getChat: getChatCmd,
  getChatAdministrators: getChatAdministratorsCmd,
  getChatGifts: getChatGiftsCmd,
  getChatMember: getChatMemberCmd,
  getChatMemberCount: getChatMemberCountCmd,
  getChatMenuButton: getChatMenuButtonCmd,
  getChatShareThemeBackdrops: getChatShareThemeBackdropsCmd,
  getForumTopicIconStickers: getForumTopicIconStickersCmd,
  getManagedBotAccessSettings: getManagedBotAccessSettingsCmd,
  getMe: getMeCmd,
  getMyCommands: getMyCommandsCmd,
  getMyDefaultAdministratorRights: getMyDefaultAdministratorRightsCmd,
  getMyDescription: getMyDescriptionCmd,
  getMyName: getMyNameCmd,
  getMyShortDescription: getMyShortDescriptionCmd,
  getUniqueGift: getUniqueGiftCmd,
  getUserChatBoosts: getUserChatBoostsCmd,
  getUserGifts: getUserGiftsCmd,
  getUserPersonalChatMessages: getUserPersonalChatMessagesCmd,
  version: versionCmd,
}

const cmdsByLowerName = _.mapKeys(cmds, (_cmd, name) => name.toLowerCase())

/**
 * Dispatches `/cmd` and `/cmd@BotName` to the matching handler; names are case-insensitive.
 * Unknown commands and commands addressed to another bot pass to next.
 */
export const cmdHandler: MiddlewareComposeFn<Context<{ text: string }>> = async (ctx, next) => {
  const text = _.trim(ctx.text)
  if (text.length >= 1000) return await next() // pass to next middleware
  const match = text.match(/^\/(\w+)(?:@(\w+))?(?:(?:\s+|(?=\{))(.+))?$/s) // a JSON5 object may follow the name without a space
  if (_.isNil(match)) return await next() // not a command

  const name = match[1].toLowerCase()
  if (!_.has(cmdsByLowerName, name)) return await next() // unknown command

  const botName = match[2]
  if (!_.isNil(botName) && botName.toLowerCase() !== (await ctx.getBotUsername())?.toLowerCase()) return await next() // for another bot

  return await cmdsByLowerName[name]({ ...ctx, cmdText: match[3] ?? '' }, next)
}
