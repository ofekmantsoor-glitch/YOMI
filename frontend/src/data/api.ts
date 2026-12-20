// The only module screens use to reach data (PRD architecture constraint 3).
// With VITE_NEON_URL set (in .env.local) the app talks to Neon; without it, it runs on the in-memory demo store.
// Adding payload encryption also happens here.
import { local } from './local'
import { createNeonApi } from './neon'

const neonUrl = import.meta.env.VITE_NEON_URL as string | undefined

export const isLocalMode = !neonUrl
export const api: ReturnType<typeof createNeonApi> = neonUrl ? createNeonApi(neonUrl) : local
export { demo, LOCAL_DEMO_PASSWORD } from './local'
export { ApiError } from './types'
export type * from './types'
