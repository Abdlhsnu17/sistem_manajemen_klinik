const REDIS_URL = process.env.REDIS_URL || "redis://localhost:6379"

type RedisClientShape = {
  connect(): Promise<void>
  get(key: string): Promise<string | null>
  set(key: string, value: string): Promise<string | null>
  on(event: "error" | "end", listener: (error?: Error) => void): void
}

type RedisModuleShape = {
  createClient(options: { url?: string }): RedisClientShape
}

let redisModule: RedisModuleShape | null | undefined
let redisClient: RedisClientShape | null = null
let isReady = false
let pendingConnect: Promise<void> | null = null

async function loadRedisModule(): Promise<RedisModuleShape | null> {
  if (redisModule !== undefined) return redisModule

  try {
    const mod = (await import("redis")) as RedisModuleShape
    redisModule = mod
    return mod
  } catch (error) {
    redisModule = null
    return null
  }
}

async function ensureClientCreated() {
  if (redisClient) return

  const mod = await loadRedisModule()
  if (!mod) return

  redisClient = mod.createClient({ url: REDIS_URL })
  redisClient.on("error", (error) => {
    console.warn("[redis] connection error:", error?.message ?? error)
  })
  redisClient.on("end", () => {
    isReady = false
  })
}

async function ensureConnected() {
  if (isReady) return
  if (pendingConnect) {
    await pendingConnect
    return
  }

  pendingConnect = (async () => {
    try {
      await ensureClientCreated()
      if (!redisClient) return
      await redisClient.connect()
      isReady = true
    } catch (error) {
      console.warn("[redis] unable to connect:", (error as Error)?.message ?? error)
    } finally {
      pendingConnect = null
    }
  })()

  await pendingConnect
}

export async function getRedisClient() {
  try {
    await ensureConnected()
  } catch (error) {
    console.warn("[redis] unexpected error before connect:", error)
  }
  return isReady ? redisClient : null
}
