import { Redis } from '@upstash/redis'
import { getConfig } from '../../config'

const { upstashRedisUrl, upstashRedisToken } = getConfig()

export const redis = new Redis({
    url: upstashRedisUrl,
    token: upstashRedisToken,
})
