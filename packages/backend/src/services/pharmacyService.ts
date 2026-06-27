import type { MedicalRecord, PharmacyRequest } from "../types";
import { now } from "../utils";
import { CollectionService } from "./collectionService";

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
      prescription: record.prescription,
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
          prescription: record.prescription,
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
    const payload: Partial<PharmacyRequest> = {
      status,
      updatedAt: now(),
    }
    if (status === "verified" || status === "processing") payload.verificationNotes = notes
    if (status === "dispensed" || status === "fulfilled") payload.dispensingNotes = notes
    return CollectionService.updateItem("pharmacyRequests", id, payload)
  }
}
