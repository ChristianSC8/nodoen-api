import { Hono } from 'hono'
import { zValidator } from '@hono/zod-validator'
import type { AppContext } from '@shared/types'
import { addVaultSchema, updateVaultSchema } from './vault.types'
import * as service from './vault.service'
import { parsePaginationParams } from '@shared/utils/pagination'

const vault = new Hono<AppContext>()

vault.get('/', async (c) => {
    const databases = c.get('databases')
    const userId = c.get('user').$id
    const params = parsePaginationParams(c.req.query())

    const result = await service.getAllTerms(
        databases,
        userId,
        params
    )

    return c.json(result)
})

vault.get('/:id', async (c) => {
    const databases = c.get('databases')
    const userId = c.get('user').$id
    const termId = c.req.param('id')

    const result = await service.getTermById(
        databases,
        userId,
        termId
    )

    return c.json(result)
})

vault.post('/', zValidator('json', addVaultSchema), async (c) => {
    const databases = c.get('databases')
    const userId = c.get('user').$id
    const body = c.req.valid('json')

    const result = await service.addTerm(
        databases,
        userId,
        body
    )

    return c.json(result, 201)
})

vault.patch('/:id', zValidator('json', updateVaultSchema), async (c) => {
    const databases = c.get('databases')
    const userId = c.get('user').$id
    const termId = c.req.param('id')
    const body = c.req.valid('json')

    const result = await service.updateTerm(
        databases,
        userId,
        termId,
        body
    )

    return c.json(result)
})

vault.delete('/:id', async (c) => {
    const databases = c.get('databases')
    const userId = c.get('user').$id
    const termId = c.req.param('id')

    await service.deleteTerm(
        databases, 
        userId, 
        termId
    )

    return c.body(null, 204)
})

export { vault as vaultRouter }
