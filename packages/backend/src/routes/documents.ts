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

/**
 * @openapi
 * /documents:
 *   get:
 *     tags: [Documents]
 *     summary: List dokumen
 *     parameters:
 *       - in: query
 *         name: category
 *         schema: { type: string }
 *     responses:
 *       200: { description: OK }
 */
documentsRouter.get("/", DocumentController.list)

/**
 * @openapi
 * /documents/{id}/view:
 *   get:
 *     tags: [Documents]
 *     summary: Lihat dokumen inline
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: OK }
 *       404: { description: Tidak ditemukan }
 */
documentsRouter.get("/:id/view", DocumentController.view)

/**
 * @openapi
 * /documents/{id}/download:
 *   get:
 *     tags: [Documents]
 *     summary: Unduh dokumen
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: OK }
 *       404: { description: Tidak ditemukan }
 */
documentsRouter.get("/:id/download", DocumentController.download)

/**
 * @openapi
 * /documents/{id}:
 *   get:
 *     tags: [Documents]
 *     summary: Ambil metadata dokumen
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: OK }
 *       404: { description: Tidak ditemukan }
 */
documentsRouter.get("/:id", DocumentController.getOne)

/**
 * @openapi
 * /documents:
 *   post:
 *     tags: [Documents]
 *     summary: Unggah dokumen baru
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             properties:
 *               file: { type: string, format: binary }
 *               title: { type: string }
 *               category: { type: string }
 *               description: { type: string }
 *               uploader: { type: string }
 *     responses:
 *       201: { description: Created }
 *       400: { description: Data tidak valid }
 */
documentsRouter.post("/", upload.single("file"), DocumentController.upload)

/**
 * @openapi
 * /documents/{id}:
 *   delete:
 *     tags: [Documents]
 *     summary: Hapus dokumen
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       204: { description: Deleted }
 *       404: { description: Tidak ditemukan }
 */
documentsRouter.delete("/:id", DocumentController.delete)
