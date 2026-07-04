import { medicineRepository } from "../modules/medicine/medicine.repository";
import { medicineService } from "../modules/medicine/medicine.service";
import type { MedicalRecord, PharmacyRequest } from "../types";
import { now } from "../utils";
import { createHttpError } from "../utils/httpError";
import { CollectionService } from "./collectionService";

const DISPENSED_STATUSES: PharmacyRequest["status"][] = ["dispensed", "fulfilled"]

export class PharmacyService {
  static async list() {
    return CollectionService.list("pharmacyRequests")
  }

  static async getByRecord(recordId: string) {
    const requests = await this.list()
    return requests.find((request) => request.medicalRecordId === recordId) ?? null
  }

  static async createFromMedicalRecord(record: MedicalRecord) {
    if (!record.prescription || record.prescription.length === 0) return null

    const patient =
      (await CollectionService.findById("patients", record.patientId)) ??
      ({ name: "Pasien tidak dikenal" } as Record<string, unknown>)
    const doctor = await CollectionService.findById("doctors", record.doctorId)

    const existing = await this.getByRecord(record.id)
    if (existing) return existing

    const payload: Partial<PharmacyRequest> = {
      medicalRecordId: record.id,
      patientId: record.patientId,
      patientName: patient.name as string,
      doctorId: doctor?.id,
      doctorName: doctor?.name,
      items: record.prescription,
      status: "requested",
      requestedAt: now(),
      updatedAt: now(),
    }

    return CollectionService.createItem("pharmacyRequests", payload)
  }

  static async syncFromMedicalRecord(record: MedicalRecord) {
    const existingRequest = await this.getByRecord(record.id)
    const hasPrescription = record.prescription && record.prescription.length > 0

    if (existingRequest) {
      if (hasPrescription) {
        // Update resep pada permintaan yang sudah ada
        const payload: Partial<PharmacyRequest> = {
          items: record.prescription,
          updatedAt: now(),
        }
        return CollectionService.updateItem("pharmacyRequests", existingRequest.id, payload)
      }
      // Hapus permintaan jika resep dikosongkan
      return CollectionService.deleteItem("pharmacyRequests", existingRequest.id)
    }
    if (hasPrescription) {
      // Buat permintaan baru jika belum ada
      return this.createFromMedicalRecord(record)
    }
    return null
  }

  static async updateStatus(id: string, status: PharmacyRequest["status"], notes?: string) {
    const existing = await CollectionService.findById("pharmacyRequests", id)
    if (!existing) return null

    if (DISPENSED_STATUSES.includes(status) && !DISPENSED_STATUSES.includes(existing.status)) {
      await this.dispenseStock(existing)
    }

    const payload: Partial<PharmacyRequest> = {
      status,
      updatedAt: now(),
    }
    if (status === "verified" || status === "processing") payload.verificationNotes = notes
    if (status === "dispensed" || status === "fulfilled") payload.dispensingNotes = notes
    return CollectionService.updateItem("pharmacyRequests", id, payload)
  }

  private static async dispenseStock(request: PharmacyRequest) {
    const items = request.items ?? request.prescription ?? []
    // Menggabungkan validasi dan update dalam satu loop untuk mengurangi race condition.
    // Meskipun tidak sepenuhnya transaksional tanpa database transaction,
    // ini lebih aman daripada memvalidasi semua lalu mengupdate semua.
    for (const item of items) {
      const medicine = await medicineRepository.findById(item.medicineId);

      if (!medicine) {
        throw createHttpError(404, `Obat ${item.medicineName} tidak ditemukan.`)
      }
      if (medicine.stock < item.quantity) {
        throw createHttpError(409, `Stok ${medicine.name} tidak cukup. Tersedia: ${medicine.stock}, diminta: ${item.quantity}.`)
      }
      const nextStock = medicine.stock - item.quantity
      await medicineService.update(medicine.id, {
        stock: nextStock,
      });

      await medicineRepository.recordStockMovement({
        medicineId: item.medicineId,
        quantityChange: -item.quantity,
        reason: "dispense",
        referenceId: request.id,
        notes: `Dispensed for patient: ${request.patientName}`,
      });
    }
  }
}
