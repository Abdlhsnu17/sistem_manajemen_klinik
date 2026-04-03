import "dotenv/config"
import express, { Router } from "express"
import cors from "cors"
import { initDataStore } from "./models/store"
import { registerCollectionRoutes } from "./routes/collections"
import { authRouter } from "./routes/auth"
import { reportsRouter } from "./routes/reports"
import { insuranceRouter } from "./routes/insurance"
import { hospitalRouter } from "./routes/hospital"
import { communicationRouter } from "./routes/communication"
import { DEFAULT_PORT, FRONTEND_URL, NODE_ENV, buildBackendUrl } from "./config/appConfig"
import { success, warn, info } from "./config/logger"
import { notFoundHandler, errorHandler } from "./middlewares/errorHandler"
import { documentsRouter } from "./routes/documents"

async function bootstrap() {
  success("Memulai backend")
  await initDataStore()
  success("Database connected successfully")
  success("Default data collections ready")

  const app = express()
  app.use(cors())
  app.use(express.json())

  const apiRouter = Router()
  apiRouter.use("/auth", authRouter)
  registerCollectionRoutes(apiRouter)
  apiRouter.use("/reports", reportsRouter)
  apiRouter.use("/insurance", insuranceRouter)
  apiRouter.use("/hospital", hospitalRouter)
  apiRouter.use("/communications", communicationRouter)
  apiRouter.use("/documents", documentsRouter)

  app.use("/api", apiRouter)
  app.get("/health", (req, res) => res.json({ status: "ok", timestamp: new Date().toISOString() }))

  app.use(notFoundHandler)
  app.use(errorHandler)

  const port = await listenWithFallback(app, DEFAULT_PORT)
  info(`🚀 Server running on port ${port}`)
  info(`🎯 Environment: ${NODE_ENV}`)
  info(`🧭 Frontend URL: ${FRONTEND_URL}`)
  info(`🌐 API URL: ${buildBackendUrl(port)}`)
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

bootstrap().catch((error) => {
  console.error("Failed to start backend", error)
  process.exit(1)
})
