import { Hono } from 'hono'
import type { AppContext } from './shared/types'
import { getConfig } from './config'
import { authRouter } from './modules/auth/auth.routes'
import { preferencesRouter } from './modules/preferences/preferences.routes'
import { healthRouter } from './shared/routes/health'
import { authMiddleware } from './shared/middleware/auth.middleware'
import { corsMiddleware } from './shared/middleware/cors.middleware'
import { errorHandler } from './shared/middleware/error-handler'
import { logRequest } from './shared/middleware/log-request'
import { vaultRouter } from './modules/vault/vault.routes'
import { readingRouter } from './modules/reading/reading.routes'
import { writingRouter } from './modules/writing/writing.routes'
import { engineRouter } from './modules/engine/engine.routes'
import { dashboardRouter } from './modules/dashboard/dashboard.routes'
import { printBanner } from './shared/utils/banner'

const { port } = getConfig()
printBanner()

const app = new Hono<AppContext>()

// ── Global middleware ──
app.use('*', corsMiddleware)
app.use('*', logRequest({ excludePaths: ['/'] }))
app.onError(errorHandler)

// ── Public routes ──
app.route('/', healthRouter)
app.route('/auth', authRouter)

// ── Protected routes ──
app.use('/vault/*', authMiddleware)
app.use('/preferences/*', authMiddleware)
app.use('/reading/*', authMiddleware)
app.use('/writing/*', authMiddleware)
app.use('/events/*', authMiddleware)
app.use('/dashboard/*', authMiddleware)

app.route('/vault', vaultRouter)
app.route('/preferences', preferencesRouter)
app.route('/reading', readingRouter)
app.route('/writing', writingRouter)
app.route('/events', engineRouter)
app.route('/dashboard', dashboardRouter)

export default { port, fetch: app.fetch }
