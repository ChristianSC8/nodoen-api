import { Hono } from 'hono'
import type { AppContext } from '../types'

export const health = new Hono<AppContext>()

health.get('/health', (c) =>
    c.json({
        status: 'healthy',
        uptime: process.uptime(),
        timestamp: new Date().toISOString()
    })
)

export { health as healthRouter }