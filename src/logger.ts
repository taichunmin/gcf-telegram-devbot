import * as _ from 'lodash-es'
import { pino, type Level } from 'pino'

const ERROR_KEYS = [
  // https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Error/Error
  'columnNumber',
  'filename',
  'lineNumber',
  'message',
  'name',
  'stack',

  // https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/AggregateError
  'errors',

  // https://nodejs.org/api/errors.html
  'address',
  'code',
  'dest',
  'errno',
  'function',
  'info',
  'library',
  'opensslErrorStack',
  'path',
  'port',
  'reason',
  'syscall',

  // node-telegram-bot-api: TelegramApiError
  'description',
  'errorCode',
  'parameters',

  // custom
  'data',
  'status',
] as const

export function errToJson<T extends Error & { cause?: any, stack?: any }> (err: T): Partial<T> {
  const tmp: any = {
    ..._.pick(err, ERROR_KEYS),
    ...(_.isNil(err.cause) ? {} : { cause: errToJson(err.cause) }),
  }
  return tmp
}

// https://cloud.google.com/logging/docs/reference/v2/rest/v2/LogEntry#logseverity
const SEVERITY: Record<Level, string> = {
  trace: 'DEBUG',
  debug: 'DEBUG',
  info: 'INFO',
  warn: 'WARNING',
  error: 'ERROR',
  fatal: 'CRITICAL',
}

// One JSON object per line, so Cloud Logging keeps each entry on a single record
// https://cloud.google.com/run/docs/logging#writing_structured_logs
export const logger = pino({
  base: undefined,
  formatters: {
    level: (label, number) => ({ severity: SEVERITY[label as Level] ?? 'DEFAULT', level: number }),
  },
  level: process.env.LOG_LEVEL ?? 'info',
  messageKey: 'message',
  serializers: { err: errToJson },
  timestamp: pino.stdTimeFunctions.isoTime,
})
