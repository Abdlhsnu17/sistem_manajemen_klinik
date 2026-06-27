import "dotenv/config"
import express, { Router } from "express"
import cors from "cors"
import helmet from "helmet"
import rateLimit from "express-rate-limit"
import swaggerUi from "swagger-ui-express"
import { initDataStore } from "./models/store"
import { registerCollectionRoutes } from "./routes/collections"
import { authRouter } from "./routes/auth"
import { reportsRouter } from "./routes/reports"
import { insuranceRouter } from "./routes/insurance"
import { hospitalRouter } from "./routes/hospital"
import { communicationRouter } from "./routes/communication"
import { DEFAULT_PORT, FRONTEND_ORIGINS, FRONTEND_URL, NODE_ENV, buildBackendUrl } from "./config/appConfig"
import { success, warn, info } from "./config/logger"
import { notFoundHandler, errorHandler } from "./middlewares/errorHandler"
import { documentsRouter } from "./routes/documents"
import { swaggerSpec } from "./config/swagger"
import { requireAuth } from "./middlewares/auth"

const apiLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 300, standardHeaders: true, legacyHeaders: false })
const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 20, standardHeaders: true, legacyHeaders: false })

export function createApp() {
  const app = express()
  app.use(helmet())
  app.use(
    cors({
      origin(origin, callback) {
        if (!origin || FRONTEND_ORIGINS.includes(origin)) return callback(null, true)
        callback(new Error("Not allowed by CORS"))
      },
      credentials: true,
    })
  )
  app.use(express.json())

  const apiRouter = Router()
  apiRouter.use("/auth", authLimiter, authRouter)
  apiRouter.use(apiLimiter, requireAuth)
  registerCollectionRoutes(apiRouter)
  apiRouter.use("/reports", reportsRouter)
  apiRouter.use("/insurance", insuranceRouter)
  apiRouter.use("/hospital", hospitalRouter)
  apiRouter.use("/communications", communicationRouter)
  apiRouter.use("/documents", documentsRouter)

  app.use("/api", apiRouter)
  app.use("/api/docs", swaggerUi.serve, swaggerUi.setup(swaggerSpec))
  app.get("/health", (req, res) => res.json({ status: "ok", timestamp: new Date().toISOString() }))

  app.use(notFoundHandler)
  app.use(errorHandler)

  return app
}

async function bootstrap() {
  success("Memulai backend")
  await initDataStore()
  success("Database connected successfully")
  success("Default data collections ready")

  const app = createApp()

  const port = await listenWithFallback(app, DEFAULT_PORT)
  info(`🚀 Server running on port ${port}`)
  info(`🎯 Environment: ${NODE_ENV}`)
  info(`🧭 Frontend URL: ${FRONTEND_URL}`)
  info(`🌐 API URL: ${buildBackendUrl(port)}`)
  info(`📚 API docs: ${buildBackendUrl(port)}/api/docs`)
}

async function listenWithFallback(app: ReturnType<typeof express>, startPort: number): Promise<number> {
  return new Promise<number>((resolve, reject) => {
    const server = app.listen(startPort, () => {
      resolve(startPort)
    })

    server.on("error", (error) => {
      if ((error as NodeJS.ErrnoException).code === "EADDRINUSE") {
        warn(`Port ${startPort} already in use. Trying port ${startPort + 1} (override with PORT env var).`)
        server.close()
        listenWithFallback(app, startPort + 1).then(resolve).catch(reject)
      } else {
        reject(error)
      }
    })
  })
}

if (require.main === module) {
  bootstrap().catch((error) => {
    console.error("Failed to start backend", error)
    process.exit(1)
  })
}
