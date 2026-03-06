import { Hono } from 'hono'
import { zValidator } from '@hono/zod-validator'
import type { AppContext } from '@shared/types'
import { feedbackRequestSchema, askRequestSchema } from './writing.types'
import * as service from './writing.service'

const writing = new Hono<AppContext>()

writing.post('/feedback', zValidator('json', feedbackRequestSchema), async (c) => {
    const databases = c.get('databases')
    const userId = c.get('user').$id
    const body = c.req.valid('json')

    const result = await service.feedback(databases, userId, body)
    return c.json(result)
})

writing.post('/ask', zValidator('json', askRequestSchema), async (c) => {
    const userId = c.get('user').$id
    const { session_id, message } = c.req.valid('json')

    const stream = await service.ask(userId, session_id, message)

    return new Response(stream, {
        headers: { 'Content-Type': 'text/plain; charset=utf-8' },
    })
})

export { writing as writingRouter }
