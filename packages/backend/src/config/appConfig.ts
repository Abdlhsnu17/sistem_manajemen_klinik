import "dotenv/config"

export const DEFAULT_PORT = Number(process.env.PORT) || 4004
export const FRONTEND_URL = process.env.FRONTEND_URL || "http://localhost:3000"
export const NODE_ENV = process.env.NODE_ENV || "development"
export const JWT_SECRET = process.env.JWT_SECRET || "dev-only-insecure-secret"
export const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || "8h"
export const buildBackendUrl = (port: number) => `http://localhost:${port}`

if (NODE_ENV === "production" && JWT_SECRET === "dev-only-insecure-secret") {
  throw new Error("JWT_SECRET must be set in production")
}
