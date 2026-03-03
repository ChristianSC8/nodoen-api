import { createMiddleware } from 'hono/factory'
import type { AppContext } from '../types'
import { createSessionClient } from '../database/appwrite'

export const authMiddleware = createMiddleware<AppContext>(async (c, next) => {
    const authHeader = c.req.header('Authorization')

    if (!authHeader?.startsWith('Bearer ')) {
        return c.json({ error: 'Unauthorized' }, 401)
    }

    const session = authHeader.split(' ')[1]!

    try {
        const { account, databases, storage } = createSessionClient(session)

        const user = await account.get()

        c.set('account', account)
        c.set('databases', databases)
        c.set('storage', storage)
        c.set('user', user)

        await next()
    } catch {
        return c.json({ error: 'Unauthorized' }, 401)
    }
})
