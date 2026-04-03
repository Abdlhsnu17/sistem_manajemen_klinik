import fs from "fs"
import path from "path"
import { randomUUID } from "crypto"
import { Router } from "express"
import multer from "multer"
import { DocumentController } from "../controllers/documentController"

const UPLOAD_DIR = path.resolve(__dirname, "..", "..", "uploads")
fs.mkdirSync(UPLOAD_DIR, { recursive: true })

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, UPLOAD_DIR)
  },
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname)
    cb(null, `${Date.now()}-${randomUUID()}${ext}`)
  },
})

const upload = multer({
  storage,
  limits: {
    fileSize: 25 * 1024 * 1024,
  },
})

export const documentsRouter = Router()

documentsRouter.get("/", DocumentController.list)
documentsRouter.get("/:id/view", DocumentController.view)
documentsRouter.get("/:id/download", DocumentController.download)
documentsRouter.get("/:id", DocumentController.getOne)
documentsRouter.post("/", upload.single("file"), DocumentController.upload)
documentsRouter.delete("/:id", DocumentController.delete)
