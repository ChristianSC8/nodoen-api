import { ErrorCode } from './error-codes'

export interface AppErrorOptions {
  code: ErrorCode
  httpStatusCode: number
  message: string
  resource?: string
  originalError?: unknown
  error?: string
}

export type AppError = {
  statusCode: string
  code: ErrorCode
  error: string
  message: string
}

/**
 * A renderable error is a handled error
 * that we want to display to our users
 */
export interface RenderableError {
  error?: string
  userStatusCode?: number
  render(): AppError
  getOriginalError(): unknown
}

/**
 * A generic error that should be always thrown for application exceptions.
 * Equivalent to StorageBackendError from storage.
 */
export class AppBackendError extends Error implements RenderableError {
  httpStatusCode: number
  originalError: unknown
  userStatusCode: number
  resource?: string
  code: ErrorCode
  metadata?: Record<string, unknown> = {}
  error?: string

  constructor(options: AppErrorOptions) {
    super(options.message)
    this.code = options.code
    this.httpStatusCode = options.httpStatusCode
    this.userStatusCode = options.httpStatusCode === 500 ? 500 : options.httpStatusCode
    this.message = options.message
    this.originalError = options.originalError
    this.resource = options.resource
    this.error = options.error
    Object.setPrototypeOf(this, AppBackendError.prototype)
  }

  static withStatusCode(statusCode: number, options: AppErrorOptions) {
    const error = new AppBackendError(options)
    error.userStatusCode = statusCode
    return error
  }

  static fromError(error?: unknown) {
    let oldErrorMessage: string
    let httpStatusCode: number
    let message: string
    let code: ErrorCode

    if (error instanceof Error) {
      code = ErrorCode.InternalError
      oldErrorMessage = error.name
      httpStatusCode = 500
      message = error.message
    } else {
      code = ErrorCode.InternalError
      oldErrorMessage = 'Internal server error'
      httpStatusCode = 500
      message = 'Internal server error'
    }

    return new AppBackendError({
      error: oldErrorMessage,
      code,
      httpStatusCode,
      message,
      originalError: error,
    })
  }

  withStatusCode(statusCode: number) {
    this.userStatusCode = statusCode
    return this
  }

  withMetadata(metadata: Record<string, unknown>) {
    this.metadata = metadata
    return this
  }

  render(): AppError {
    return {
      statusCode: this.httpStatusCode.toString(),
      code: this.code,
      error: this.error || this.code,
      message: this.message,
    }
  }

  getOriginalError() {
    return this.originalError
  }
}

/**
 * Determines if an error is a renderable error
 */
export function isRenderableError(error: unknown): error is RenderableError {
  return !!error && typeof error === 'object' && 'render' in error
}
