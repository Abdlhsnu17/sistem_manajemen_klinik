import bcrypt from "bcryptjs";
import type { NextFunction, Request, Response } from "express";
import type { CollectionName } from "../models/defaultData";
import { AuditService } from "../services/auditService";
import { AuthService } from "../services/authService";
import { BillingService } from "../services/billingService";
import { CollectionService } from "../services/collectionService";
import { LabOrderService } from "../services/labOrderService";
import { LabResultService } from "../services/labResultService";
import { MedicalEquipmentService } from "../services/medicalEquipmentService";
import { PharmacyService } from "../services/pharmacyService";
import type { LabResult, MedicalRecord, PaymentRecord, PharmacyRequest } from "../types";
import { sanitizeUser } from "../utils";

const WORKFLOW_ONLY_APPOINTMENT_STATUSES = ["Diperiksa", "Selesai"]

export class CollectionController {
  static async list<K extends CollectionName>(req: Request, res: Response, collection: K, next: NextFunction) {
    try {
      if (collection === "users") {
        const users = await AuthService.listUsers()
        return res.json(users.map(sanitizeUser))
      }

      if (collection === "billingRecords") {
        await BillingService.syncAll()
      }

      const data = await CollectionService.list(collection)
      return res.json(data)
    } catch (error) {
      next(error)
    }
  }

  static async getOne<K extends CollectionName>(req: Request, res: Response, collection: K, next: NextFunction) {
    try {
      if (collection === "users") {
        const user = await AuthService.findUserById(req.params.id)
        if (!user) return res.status(404).json({ message: "Item tidak ditemukan" })
        return res.json(sanitizeUser(user))
      }

      const item = await CollectionService.findById(collection, req.params.id)
      if (!item) return res.status(404).json({ message: "Item tidak ditemukan" })
      return res.json(item)
    } catch (error) {
      next(error)
    }
  }

  static async create<K extends CollectionName>(req: Request, res: Response, collection: K, next: NextFunction) {
    try {
      if (collection === "users") {
        const hashedPassword = await bcrypt.hash(req.body.password, 10)
        const user = await AuthService.createUserWithPassword(req.body, hashedPassword)
        return res.status(201).json(sanitizeUser(user))
      }

      if (
        collection === "appointments" &&
        typeof req.body.status === "string" &&
        WORKFLOW_ONLY_APPOINTMENT_STATUSES.includes(req.body.status)
      ) {
        return res.status(409).json({
          message: `Status kunjungan "${req.body.status}" hanya dapat dibuat melalui alur pemeriksaan (/workflows/visits).`,
        })
      }

      if (collection === "billingRecords" && req.body.total !== undefined) {
        return res.status(409).json({
          message: "Total tagihan dihitung otomatis dan tidak dapat diisi manual. Gunakan endpoint /workflows/billing/sync.",
        })
      }

      const createPayload = collection === "medicalRecords"
        ? { status: "completed", ...req.body }
        : req.body
      const item =
        collection === "payments"
          ? await BillingService.recordPayment(createPayload as Partial<PaymentRecord>)
          : await CollectionService.createItem(collection, createPayload)
      if (collection === "medicalRecords") {
        await PharmacyService.createFromMedicalRecord(item as MedicalRecord)
        await LabOrderService.syncFromMedicalRecord(item as MedicalRecord)
        await BillingService.syncFromMedicalRecord(item as MedicalRecord)
        await MedicalEquipmentService.syncFromMedicalRecord(item as MedicalRecord)
      }
      if (collection === "labResults") {
        await LabResultService.syncFromResult(item as LabResult)
      }
      await AuditService.record({
        collection,
        itemId: (item as { id: string }).id,
        action: "create",
        user: req.user,
        after: item,
      })
      return res.status(201).json(item)
    } catch (error) {
      if (error instanceof Error && error.message.includes("terdaftar")) {
        return res.status(409).json({ message: error.message })
      }
      next(error)
    }
  }

  static async update<K extends CollectionName>(req: Request, res: Response, collection: K, next: NextFunction) {
    try {
      if (collection === "users") {
        const payload = { ...req.body }
        if (typeof payload.password === "string" && payload.password) {
          payload.password = await bcrypt.hash(payload.password, 10)
        } else {
          delete payload.password
        }

        const updated = await AuthService.updateUser(req.params.id, payload)
        if (!updated) return res.status(404).json({ message: "Item tidak ditemukan" })
        return res.json(sanitizeUser(updated))
      }

      const before = await CollectionService.findById(collection, req.params.id)
      if (!before) return res.status(404).json({ message: "Item tidak ditemukan" })

      if (collection === "medicalRecords" && (before as MedicalRecord).status === "locked") {
        return res.status(409).json({ message: "Rekam medis sudah dikunci dan tidak dapat diubah." })
      }

      if (
        collection === "appointments" &&
        typeof req.body.status === "string" &&
        WORKFLOW_ONLY_APPOINTMENT_STATUSES.includes(req.body.status)
      ) {
        return res.status(409).json({
          message: `Status kunjungan tidak dapat diubah langsung menjadi "${req.body.status}". Gunakan endpoint /workflows/visits/start-exam atau /workflows/visits/finish-exam.`,
        })
      }

      if (collection === "billingRecords" && req.body.total !== undefined) {
        return res.status(409).json({
          message: "Total tagihan dihitung otomatis dan tidak dapat diubah manual. Gunakan endpoint /workflows/billing/sync.",
        })
      }

      let updatePayload = req.body
      if (collection === "medicalRecords" && req.body.status === "locked") {
        updatePayload = {
          ...req.body,
          lockedAt: new Date().toISOString(),
          lockedBy: req.user?.id,
        }
      }

      let updated =
        collection === "pharmacyRequests" && typeof req.body.status === "string"
          ? ((await PharmacyService.updateStatus(
              req.params.id,
              req.body.status as PharmacyRequest["status"],
              req.body.verificationNotes ?? req.body.dispensingNotes,
            )) as Awaited<ReturnType<typeof CollectionService.updateItem<K>>>)
          : collection === "payments"
            ? ((await BillingService.updatePayment(req.params.id, updatePayload as Partial<PaymentRecord>)) as Awaited<ReturnType<typeof CollectionService.updateItem<K>>>)
          : await CollectionService.updateItem(collection, req.params.id, updatePayload)
      if (!updated) return res.status(404).json({ message: "Item tidak ditemukan" })

      if (collection === "medicalRecords") {
        await PharmacyService.syncFromMedicalRecord(updated as MedicalRecord)
        await LabOrderService.syncFromMedicalRecord(updated as MedicalRecord)
        await BillingService.syncFromMedicalRecord(updated as MedicalRecord)
        await MedicalEquipmentService.syncFromMedicalRecord(updated as MedicalRecord, before as MedicalRecord)
      }
      if (collection === "labResults") {
        await LabResultService.syncFromResult(updated as LabResult)
        const previousOrderId = (before as { labOrderId?: string }).labOrderId
        const currentOrderId = (updated as { labOrderId?: string }).labOrderId
        if (previousOrderId && previousOrderId !== currentOrderId) {
          await LabResultService.syncFromOrderId(previousOrderId)
        }
      }

      await AuditService.record({
        collection,
        itemId: req.params.id,
        action: collection === "medicalRecords" && req.body.status === "locked" ? "lock" : "update",
        user: req.user,
        before,
        after: updated,
        reason: req.body.auditReason,
      })

      return res.json(updated)
    } catch (error) {
      next(error)
    }
  }

  static async remove<K extends CollectionName>(req: Request, res: Response, collection: K, next: NextFunction) {
    try {
      if (collection === "users") {
        const deleted = await AuthService.deleteUser(req.params.id)
        if (!deleted) return res.status(404).json({ message: "Item tidak ditemukan" })
        return res.status(204).end()
      }

      const before = await CollectionService.findById(collection, req.params.id)
      if (!before) return res.status(404).json({ message: "Item tidak ditemukan" })
      if (collection === "medicalRecords" && (before as MedicalRecord).status === "locked") {
        return res.status(409).json({ message: "Rekam medis sudah dikunci dan tidak dapat dihapus." })
      }

      const deleted = await CollectionService.deleteItem(collection, req.params.id)
      if (!deleted) return res.status(404).json({ message: "Item tidak ditemukan" })
      if (collection === "payments") {
        await BillingService.syncByRecordId((before as PaymentRecord).medicalRecordId)
      }
      if (collection === "labResults") {
        const orderId = (before as { labOrderId?: string }).labOrderId
        if (orderId) {
          await LabResultService.syncFromOrderId(orderId)
        }
      }
      if (collection === "medicalRecords") {
        await MedicalEquipmentService.releaseFromMedicalRecord(before as MedicalRecord)
      }
      await AuditService.record({
        collection,
        itemId: req.params.id,
        action: "delete",
        user: req.user,
        before,
      })
      return res.status(204).end()
    } catch (error) {
      next(error)
    }
  }
}
