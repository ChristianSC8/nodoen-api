import { AppBackendError } from './app-error'

export enum ErrorCode {
  // Auth
  InvalidJWT = 'InvalidJWT',
  ExpiredToken = 'ExpiredToken',
  Unauthorized = 'Unauthorized',
  Forbidden = 'Forbidden',

  // Validation
  InvalidRequest = 'InvalidRequest',
  MissingParameter = 'MissingParameter',
  InvalidParameter = 'InvalidParameter',

  // Resources
  NotFound = 'NotFound',
  ResourceAlreadyExists = 'ResourceAlreadyExists',
  Conflict = 'Conflict',

  // Rate limiting
  TooManyRequests = 'TooManyRequests',

  // Server
  InternalError = 'InternalError',
  ServiceUnavailable = 'ServiceUnavailable',
  ExternalServiceError = 'ExternalServiceError',
}

export const ERRORS = {
  // Auth
  InvalidJWT: (e?: Error) =>
    new AppBackendError({
      code: ErrorCode.InvalidJWT,
      httpStatusCode: 401,
      message: e?.message || 'Invalid or malformed token',
      originalError: e,
    }),

  ExpiredToken: (e?: Error) =>
    new AppBackendError({
      code: ErrorCode.ExpiredToken,
      httpStatusCode: 401,
      message: 'The provided token has expired',
      originalError: e,
    }),

  Unauthorized: (message?: string, e?: Error) =>
    new AppBackendError({
      code: ErrorCode.Unauthorized,
      httpStatusCode: 401,
      message: message || 'Authentication required',
      originalError: e,
    }),

  Forbidden: (action?: string, e?: Error) =>
    new AppBackendError({
      error: 'Forbidden',
      code: ErrorCode.Forbidden,
      httpStatusCode: 403,
      message: action || 'You do not have permission to perform this action',
      originalError: e,
    }),

  // Validation
  InvalidRequest: (message?: string, e?: Error) =>
    new AppBackendError({
      code: ErrorCode.InvalidRequest,
      httpStatusCode: 400,
      message: message || 'Invalid request',
      originalError: e,
    }),

  MissingParameter: (parameter: string, e?: Error) =>
    new AppBackendError({
      code: ErrorCode.MissingParameter,
      httpStatusCode: 400,
      message: `Missing required parameter: ${parameter}`,
      originalError: e,
    }),

  InvalidParameter: (parameter: string, opts?: { error?: Error; message?: string }) =>
    new AppBackendError({
      code: ErrorCode.InvalidParameter,
      httpStatusCode: 400,
      message: opts?.message || `Invalid parameter: ${parameter}`,
      originalError: opts?.error,
    }),

  // Resources
  NotFound: (resource: string, e?: Error) =>
    new AppBackendError({
      error: 'Not Found',
      code: ErrorCode.NotFound,
      httpStatusCode: 404,
      message: `${resource} not found`,
      originalError: e,
    }),

  ResourceAlreadyExists: (resource?: string, e?: Error) =>
    new AppBackendError({
      error: 'Duplicate',
      code: ErrorCode.ResourceAlreadyExists,
      httpStatusCode: 409,
      message: resource ? `${resource} already exists` : 'The resource already exists',
      originalError: e,
    }),

  Conflict: (message: string, e?: Error) =>
    new AppBackendError({
      code: ErrorCode.Conflict,
      httpStatusCode: 409,
      message,
      originalError: e,
    }),

  // Rate limiting
  TooManyRequests: (message?: string, e?: Error) =>
    new AppBackendError({
      code: ErrorCode.TooManyRequests,
      httpStatusCode: 429,
      message: message || 'Too many requests, please try again later',
      originalError: e,
    }),

  // Server
  InternalError: (e?: Error, message?: string) =>
    new AppBackendError({
      code: ErrorCode.InternalError,
      httpStatusCode: 500,
      message: message || 'Internal server error',
      originalError: e,
    }),

  ServiceUnavailable: (service?: string, e?: Error) =>
    new AppBackendError({
      code: ErrorCode.ServiceUnavailable,
      httpStatusCode: 503,
      message: service ? `${service} is temporarily unavailable` : 'Service temporarily unavailable',
      originalError: e,
    }),

  ExternalServiceError: (service: string, e?: Error) =>
    new AppBackendError({
      code: ErrorCode.ExternalServiceError,
      httpStatusCode: 502,
      message: `External service error: ${service}`,
      originalError: e,
    }),
}

export function isAppError(errorType: ErrorCode, error: unknown): error is AppBackendError {
  return error instanceof AppBackendError && error.code === errorType
}

export function normalizeRawError(error: unknown) {
  if (error instanceof Error) {
    const statusCode =
      error instanceof AppBackendError && error.httpStatusCode ? error.httpStatusCode : 0
    return {
      raw: JSON.stringify(error),
      name: error.name,
      message: error.message,
      stack: error.stack,
      statusCode,
    }
  }

  try {
    return { raw: JSON.stringify(error) }
  } catch {
    return { raw: 'Failed to stringify error' }
  }
}
