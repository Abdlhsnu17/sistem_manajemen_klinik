import { CollectionService } from "./collectionService"
import { now } from "../utils"
import type { MedicalRecord, PharmacyRequest } from "../types"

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
      prescription: record.prescription,
      status: "pending",
      requestedAt: now(),
      updatedAt: now(),
    }

    return CollectionService.createItem("pharmacyRequests", payload)
  }

  static async updateStatus(id: string, status: PharmacyRequest["status"], notes?: string) {
    const payload: Partial<PharmacyRequest> = {
      status,
      updatedAt: now(),
    }
    if (status === "verified") payload.verificationNotes = notes
    if (status === "dispensed") payload.dispensingNotes = notes
    return CollectionService.updateItem("pharmacyRequests", id, payload)
  }
}
