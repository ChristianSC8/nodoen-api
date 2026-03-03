import { Hono } from 'hono'
import { zValidator } from '@hono/zod-validator'
import type { AppContext } from '@shared/types'
import { updatePreferencesSchema } from './preferences.types'
import { getPreferences, updatePreferences } from './preferences.service'

const preferences = new Hono<AppContext>()

preferences.get('/', async (c) => {
    const databases = c.get('databases')
    const userId = c.get('user').$id

    const result = await getPreferences(databases, userId)
    return c.json(result)
})

preferences.patch('/', zValidator('json', updatePreferencesSchema), async (c) => {
    const databases = c.get('databases')
    const userId = c.get('user').$id
    const body = c.req.valid('json')

    const result = await updatePreferences(databases, userId, body)
    return c.json(result)
})

export { preferences as preferencesRouter }
