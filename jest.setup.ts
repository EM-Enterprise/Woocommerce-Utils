import { setCredentials } from '@/api/Credentials'
import { z } from 'zod'
import { createErrorMap } from 'zod-validation-error'

z.config({ customError: createErrorMap() })

beforeEach(() => {
  setCredentials({
    consumerKey: process.env.CONSUMER_KEY!,
    consumerSecret: process.env.CONSUMER_SECRET!,
    url: process.env.DOMAIN!,
  })
})
