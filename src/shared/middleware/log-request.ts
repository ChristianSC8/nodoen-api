import type { MiddlewareHandler } from 'hono'
import { logger, logSchema } from '../monitoring'

interface LogRequestOptions {
  excludePaths?: string[]
}

/**
 * Request logging middleware for Hono.
 * Equivalent to storage's log-request plugin.
 *
 * Logs every request with automatic log level:
 *   2xx → info
 *   4xx → warn
 *   5xx → error
 */
export const logRequest = (options?: LogRequestOptions): MiddlewareHandler => {
  const excludePaths = options?.excludePaths || []

  return async (c, next) => {
    if (excludePaths.includes(c.req.path)) {
      await next()
      return
    }

    const startTime = Date.now()

    await next()

    const responseTime = Date.now() - startTime
    const statusCode = c.res.status
    const method = c.req.method
    const path = c.req.path
    const userAgent = c.req.header('user-agent')
    const clientIP =
      c.req.header('x-forwarded-for')?.split(',')[0]?.trim() ||
      c.req.header('x-real-ip') ||
      'unknown'

    const userId = c.get('userId' as never) as string | undefined

    const message = `${method} | ${statusCode} | ${responseTime}ms | ${path}`

    logSchema.request(logger, message, {
      type: 'request',
      method,
      path,
      statusCode,
      responseTime,
      userAgent,
      clientIP,
      error: (c as any).error,
      userId,
    })
  }
}
