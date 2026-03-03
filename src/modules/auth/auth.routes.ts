import { Hono } from 'hono'
import { zValidator } from '@hono/zod-validator'
import { registerSchema, loginSchema } from './auth.types'
import { register, login, logout } from './auth.service'
import { authMiddleware } from '@shared/middleware/auth.middleware'

const auth = new Hono()

auth.post('/sign-up', zValidator('json', registerSchema), async (c) => {
  const body = c.req.valid('json')
  const result = await register(body)
  return c.json(result, 201)
})

auth.post('/sign-in', zValidator('json', loginSchema), async (c) => {
  const body = c.req.valid('json')
  const result = await login(body)
  return c.json(result, 200)
})

auth.delete('/sign-out', authMiddleware, async (c) => {
  const token = c.req.header('Authorization')!.split(' ')[1]
  await logout(token!)
  return c.json({ message: 'Session closed' }, 200)
})

auth.get('/me', authMiddleware, async (c) => {
  const user = c.get('user')
  return c.json({
    id: user.$id,
    name: user.name,
    email: user.email
  })
})

export { auth as authRouter }
