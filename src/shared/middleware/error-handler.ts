import type { Context } from 'hono'
import type { AppError } from '../errors'
import { ErrorCode, isRenderableError, AppBackendError } from '../errors'
import { logger, logSchema } from '../monitoring'

/**
 * The global error handler for all uncaught exceptions within a request.
 * We try our best to display meaningful information to our users
 * and log any error that occurs.
 *
 * Equivalent to storage's setErrorHandler, adapted for Hono.
 */
export const errorHandler = (error: Error, c: Context) => {
  
  const formatter = (e: AppError) => e

  // Log the error for observability (same pattern as storage)
  logSchema.error(logger, `[${c.req.method}] ${c.req.path}`, {
    type: 'error-handler',
    error,
    metadata: error instanceof AppBackendError
      ? {
          code: error.code,
          httpStatusCode: error.httpStatusCode,
          resource: error.resource,
          ...error.metadata,
        }
      : undefined,
  })

  // Renderable error — our own AppBackendError or anything implementing render()
  if (isRenderableError(error)) {
    const renderableError = error.render()
    const statusCode = error.userStatusCode
      ? error.userStatusCode
      : renderableError.statusCode === '500'
        ? 500
        : 400

    return c.json(
      formatter({
        ...renderableError,
        error: error.error || renderableError.code,
      }),
      statusCode as any
    )
  }

  // HTTPException from Hono (validation errors, 404s, etc.)
  if ('status' in error && typeof (error as any).status === 'number') {
    const status = (error as any).status as number
    return c.json(
      formatter({
        statusCode: `${status}`,
        error: error.name,
        code: ErrorCode.InternalError,
        message: error.message,
      }),
      status as any
    )
  }

  // Unknown / unhandled error — always 500
  return c.json(
    formatter({
      statusCode: '500',
      error: 'Internal',
      code: ErrorCode.InternalError,
      message: 'Internal Server Error',
    }),
    500
  )
}
