import type { NextFunction, Request, Response } from "express";
import { access, unlink } from "fs/promises";
import { DocumentService } from "../services/documentService";
import type { DocumentCategory } from "../types";

const DOCUMENT_CATEGORIES: DocumentCategory[] = [
  "laporan-barang-masuk",
  "berita-surat-masuk",
  "komunikasi-antar-unit",
  "lainnya",
]

function isValidCategory(value: unknown): value is DocumentCategory {
  return typeof value === "string" && DOCUMENT_CATEGORIES.includes(value as DocumentCategory)
}

async function cleanupUploadedFile(file?: Express.Multer.File) {
  if (!file) return
  try {
    await unlink(file.path)
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") {
      console.warn("[documents] failed to cleanup rejected upload", (error as Error)?.message ?? error)
    }
  }
}

export class DocumentController {
  static async list(req: Request, res: Response, next: NextFunction) {
    try {
      let documents = await DocumentService.list()
      const { category } = req.query
      if (typeof category === "string" && isValidCategory(category)) {
        documents = documents.filter((doc) => doc.category === category)
      }
      res.json(documents)
    } catch (error) {
      next(error)
    }
  }

  static async getOne(req: Request, res: Response, next: NextFunction) {
    try {
      const document = await DocumentService.findById(req.params.id)
      if (!document) return res.status(404).json({ message: "Dokumen tidak ditemukan" })
      res.json(document)
    } catch (error) {
      next(error)
    }
  }

  static async view(req: Request, res: Response, next: NextFunction) {
    try {
      const document = await DocumentService.findById(req.params.id)
      if (!document) return res.status(404).json({ message: "Dokumen tidak ditemukan" })

      const filePath = DocumentService.getFilePath(document.filename)
      await access(filePath)
      res.sendFile(filePath, {
        headers: {
          "Content-Disposition": `inline; filename="${document.originalName}"`,
        },
      })
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === "ENOENT") {
        return res.status(404).json({ message: "File tidak ditemukan" })
      }
      next(error)
    }
  }

  static async upload(req: Request, res: Response, next: NextFunction) {
    try {
      const file = req.file
      if (!file) {
        return res.status(400).json({ message: "File diperlukan" })
      }

      const { title, category, description, uploader, patientId, medicalRecordId, labOrderId, insuranceClaimId } = req.body
      if (!title || typeof title !== "string" || !title.trim()) {
        await cleanupUploadedFile(file)
        return res.status(400).json({ message: "Judul dokumen diperlukan" })
      }

      if (!isValidCategory(category)) {
        await cleanupUploadedFile(file)
        return res.status(400).json({ message: "Kategori dokumen tidak valid" })
      }

      const document = await DocumentService.create({
        title: title.trim(),
        category,
        description: typeof description === "string" ? description.trim() : undefined,
        filename: file.filename,
        originalName: file.originalname,
        mimeType: file.mimetype,
        size: file.size,
        uploader: typeof uploader === "string" ? uploader.trim() : undefined,
        patientId: typeof patientId === "string" ? patientId.trim() : undefined,
        medicalRecordId: typeof medicalRecordId === "string" ? medicalRecordId.trim() : undefined,
        labOrderId: typeof labOrderId === "string" ? labOrderId.trim() : undefined,
        insuranceClaimId: typeof insuranceClaimId === "string" ? insuranceClaimId.trim() : undefined,
      })

      res.status(201).json(document)
    } catch (error) {
      next(error)
    }
  }

  static async download(req: Request, res: Response, next: NextFunction) {
    try {
      const document = await DocumentService.findById(req.params.id)
      if (!document) return res.status(404).json({ message: "Dokumen tidak ditemukan" })

      const filePath = DocumentService.getFilePath(document.filename)
      await access(filePath)
      res.download(filePath, document.originalName)
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === "ENOENT") {
        return res.status(404).json({ message: "File tidak ditemukan" })
      }
      next(error)
    }
  }

  static async delete(req: Request, res: Response, next: NextFunction) {
    try {
      const deleted = await DocumentService.delete(req.params.id)
      if (!deleted) return res.status(404).json({ message: "Dokumen tidak ditemukan" })
      res.status(204).send()
    } catch (error) {
      next(error)
    }
  }
}
