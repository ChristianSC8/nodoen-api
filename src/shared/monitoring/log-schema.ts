import type { BaseLogger } from 'pino'

export interface RequestLog {
  type: 'request'
  method: string
  path: string
  statusCode: number
  responseTime: number
  userAgent?: string
  clientIP?: string
  error?: Error | unknown
  userId?: string
}

export interface ErrorLog {
  type: string
  error?: Error | unknown
  metadata?: Record<string, unknown>
}

export interface InfoLog {
  type: string
  metadata?: Record<string, unknown>
}

export const logSchema = {
  info: (log: BaseLogger, message: string, data: InfoLog) =>
    log.info(data, message),

  warning: (log: BaseLogger, message: string, data: InfoLog | ErrorLog) =>
    log.warn(data, message),

  request: (log: BaseLogger, message: string, data: RequestLog) => {
    const logLevel = resolveLogLevel(data.statusCode)
    log[logLevel](data, message)
  },

  error: (log: BaseLogger, message: string, data: ErrorLog) =>
    log.error(data, message),
}

function resolveLogLevel(statusCode: number): 'info' | 'warn' | 'error' {
  if (statusCode >= 500) return 'error'
  if (statusCode >= 400) return 'warn'
  return 'info'
}
