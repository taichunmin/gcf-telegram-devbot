import { pino, type Level } from 'pino'
import { errToJson } from './errToJson'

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
