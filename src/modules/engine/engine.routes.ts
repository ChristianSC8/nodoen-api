import { Hono } from 'hono'
import type { AppContext } from '@shared/types'
import * as service from './engine.service'
import { parsePaginationParams } from '@shared/utils/pagination'
import type { EventFilters } from './engine.types'

const engine = new Hono<AppContext>()

engine.get('/', async (c) => {
    const databases = c.get('databases')
    const userId = c.get('user').$id
    const params = parsePaginationParams(c.req.query())

    const filters: EventFilters = {
        vault_id: c.req.query('vault_id'),
        type: c.req.query('type'),
        module: c.req.query('module'),
        is_correct: c.req.query('is_correct'),
    }

    const result = await service.getAllEvents(
        databases,
        userId,
        filters,
        params
    )

    return c.json(result)
})

engine.get('/:id', async (c) => {
    const databases = c.get('databases')
    const userId = c.get('user').$id
    const eventId = c.req.param('id')

    const result = await service.getEventById(
        databases,
        userId,
        eventId
    )

    return c.json(result)
})

export { engine as engineRouter }
