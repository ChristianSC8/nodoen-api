import { Hono } from 'hono'
import { zValidator } from '@hono/zod-validator'
import type { AppContext } from '@shared/types'
import { generateRequestSchema, askRequestSchema } from './reading.types'
import * as service from './reading.service'

const reading = new Hono<AppContext>()

reading.post('/generate', zValidator('json', generateRequestSchema), async (c) => {
    const databases = c.get('databases')
    const userId = c.get('user').$id
    const body = c.req.valid('json')

    const result = await service.generate(
        databases,
        userId,
        body
    )

    return c.json(result)
})

reading.post('/ask', zValidator('json', askRequestSchema), async (c) => {
    const userId = c.get('user').$id
    const { session_id, message } = c.req.valid('json')

    const stream = await service.ask(
        userId,
        session_id,
        message
    )

    return new Response(stream, {
        headers: { 'Content-Type': 'text/plain; charset=utf-8' },
    })
})

export { reading as readingRouter }
