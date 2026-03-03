import { cors } from 'hono/cors'
import { getConfig } from '../../config'

const { isProduction } = getConfig()

/**
 * CORS middleware with environment-aware configuration.
 *
 * - Development: allows all origins for easy local testing.
 * - Production: restrict to your actual frontend domain(s).
 *
 * Hono's built-in `cors()` handles preflight (OPTIONS) automatically,
 * so there's no need for a manual OPTIONS handler.
 */
export const corsMiddleware = cors({
    origin: isProduction
        ? ['https://nodoen.app']      
        : '*',
    allowMethods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
    allowHeaders: ['Content-Type', 'Authorization'],
    exposeHeaders: ['X-Request-Id'],
    maxAge: 600,                    
    credentials: true,
})
