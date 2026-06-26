declare module "redis" {
  export type RedisClientShape = {
    connect(): Promise<void>
    get(key: string): Promise<string | null>
    set(key: string, value: string): Promise<string | null>
    on(event: "error" | "end", listener: (error?: Error) => void): void
  }

  export type RedisModuleShape = {
    createClient(options?: {
      url?: string
      socket?: {
        connectTimeout?: number
        reconnectStrategy?: false | ((retries: number) => false | number | Error)
      }
    }): RedisClientShape
  }

  export function createClient(options?: {
    url?: string
    socket?: {
      connectTimeout?: number
      reconnectStrategy?: false | ((retries: number) => false | number | Error)
    }
  }): RedisClientShape
}
