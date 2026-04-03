import "dotenv/config"

export const DEFAULT_PORT = Number(process.env.PORT) || 4004
export const FRONTEND_URL = process.env.FRONTEND_URL || "http://localhost:3000"
export const NODE_ENV = process.env.NODE_ENV || "development"
export const buildBackendUrl = (port: number) => `http://localhost:${port}`
