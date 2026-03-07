import { Hono } from 'hono'
import type { AppContext } from '@shared/types'
import type { ActivityPeriod } from './dashboard.types'
import * as service from './dashboard.service'

const dashboard = new Hono<AppContext>()

dashboard.get('/summary', async (c) => {
    const databases = c.get('databases')
    const userId = c.get('user').$id

    const result = await service.getSummary(databases, userId)
    return c.json(result)
})

dashboard.get('/vault', async (c) => {
    const databases = c.get('databases')
    const userId = c.get('user').$id

    const result = await service.getVaultMetrics(databases, userId)
    return c.json(result)
})

dashboard.get('/activity', async (c) => {
    const databases = c.get('databases')
    const userId = c.get('user').$id
    const period = (c.req.query('period') || '30d') as ActivityPeriod

    const validPeriods: ActivityPeriod[] = ['7d', '30d', '90d']
    const safePeriod = validPeriods.includes(period) ? period : '30d'

    const result = await service.getActivityMetrics(databases, userId, safePeriod)
    return c.json(result)
})

dashboard.get('/accuracy', async (c) => {
    const databases = c.get('databases')
    const userId = c.get('user').$id
    const period = (c.req.query('period') || '30d') as ActivityPeriod

    const validPeriods: ActivityPeriod[] = ['7d', '30d', '90d']
    const safePeriod = validPeriods.includes(period) ? period : '30d'

    const result = await service.getAccuracyMetrics(databases, userId, safePeriod)
    return c.json(result)
})

dashboard.get('/progress', async (c) => {
    const databases = c.get('databases')
    const userId = c.get('user').$id

    const result = await service.getProgressMetrics(databases, userId)
    return c.json(result)
})

dashboard.get('/words-ranking', async (c) => {
    const databases = c.get('databases')
    const userId = c.get('user').$id

    const result = await service.getWordsRanking(databases, userId)
    return c.json(result)
})

dashboard.get('/heatmap', async (c) => {
    const databases = c.get('databases')
    const userId = c.get('user').$id

    const result = await service.getHeatmap(databases, userId)
    return c.json(result)
})

dashboard.get('/state-history', async (c) => {
    const databases = c.get('databases')
    const userId = c.get('user').$id

    const result = await service.getStateHistory(databases, userId)
    return c.json(result)
})

dashboard.get('/growth', async (c) => {
    const databases = c.get('databases')
    const userId = c.get('user').$id

    const result = await service.getGrowth(databases, userId)
    return c.json(result)
})

export { dashboard as dashboardRouter }
