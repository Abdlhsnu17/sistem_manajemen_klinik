import { Router } from "express"
import fs from "fs"
import path from "path"
import { randomUUID } from "crypto"
import multer from "multer"
import { requireRole } from "../middlewares/auth"
import { AuthService } from "../services/authService"
import { LogbookService } from "../services/logbookService"
import { sendSuccess } from "../utils/apiResponse"
import { createHttpError } from "../utils/httpError"

export const logbooksRouter = Router()
const allRoles = ["admin", "dokter", "bidan", "perawat", "teknis", "umum"] as const
const uploadDir = path.resolve(__dirname, "..", "..", "uploads", "logbooks")
fs.mkdirSync(uploadDir, { recursive: true })
const allowedExtensions = new Set([".pdf", ".doc", ".docx", ".jpg", ".jpeg", ".png", ".xls", ".xlsx", ".ppt", ".pptx", ".zip", ".rar"])
const uploadProof = multer({
  storage: multer.diskStorage({ destination: uploadDir, filename: (_req, file, cb) => cb(null, `${Date.now()}-${randomUUID()}${path.extname(file.originalname)}`) }),
  limits: { fileSize: 2 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => cb(null, allowedExtensions.has(path.extname(file.originalname).toLowerCase())),
})

function dateParam(value: unknown, fallback: string) {
  const date = typeof value === "string" ? value : fallback
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw createHttpError(400, "Format tanggal harus YYYY-MM-DD")
  return date
}

logbooksRouter.post("/entries", requireRole(...allRoles), (req, res, next) => uploadProof.single("file")(req, res, (error) => {
  if (error) return next(createHttpError(400, error instanceof multer.MulterError && error.code === "LIMIT_FILE_SIZE" ? "Ukuran dokumen maksimal 2 MB" : "Dokumen pendukung tidak valid"))
  next()
}), async (req, res, next) => {
  try {
    const user = await AuthService.findUserById(req.user!.id)
    if (!user) throw createHttpError(401, "Pengguna tidak ditemukan")
    sendSuccess(res, await LogbookService.create(user, { ...req.body, supportingDocumentName: req.file?.filename ?? undefined }), 201)
  } catch (error) { next(error) }
})

// Nama dan role saja; dipakai untuk menetapkan petugas pengganti tanpa membagikan data akun.
logbooksRouter.get("/staff", requireRole(...allRoles), async (_req, res, next) => {
  try {
    sendSuccess(res, await LogbookService.getStaffDirectory())
  } catch (error) { next(error) }
})

logbooksRouter.get("/daily", requireRole(...allRoles), async (req, res, next) => {
  try {
    const requestedUserId = typeof req.query.userId === "string" ? req.query.userId : req.user!.id
    if (requestedUserId !== req.user!.id && req.user!.role !== "admin") throw createHttpError(403, "Anda hanya dapat melihat logbook sendiri")
    const date = dateParam(req.query.date, new Date().toISOString().slice(0, 10))
    sendSuccess(res, await LogbookService.daily(requestedUserId, date))
  } catch (error) { next(error) }
})

logbooksRouter.get("/summaries", requireRole(...allRoles), async (req, res, next) => {
  try {
    const today = new Date().toISOString().slice(0, 10)
    const from = dateParam(req.query.from, today.slice(0, 8) + "01")
    const to = dateParam(req.query.to, today)
    const requestedUserId = typeof req.query.userId === "string" ? req.query.userId : undefined
    if (requestedUserId && requestedUserId !== req.user!.id && req.user!.role !== "admin") throw createHttpError(403, "Anda hanya dapat melihat ringkasan sendiri")
    sendSuccess(res, await LogbookService.summaries(from, to, req.user!.role === "admin" ? requestedUserId : req.user!.id))
  } catch (error) { next(error) }
})

// Role pimpinan dan SDM pada instalasi ini dipetakan ke role administrator.
logbooksRouter.post("/entries/:id/validate", requireRole("admin"), async (req, res, next) => {
  try {
    sendSuccess(res, await LogbookService.validate(req.params.id, req.body.status, req.user!.nip, req.body.validationNote))
  } catch (error) { next(error) }
})
