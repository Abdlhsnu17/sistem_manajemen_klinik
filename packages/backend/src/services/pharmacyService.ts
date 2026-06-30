import db from "../config/mysqlClient";
import type { MedicalRecord, PharmacyRequest } from "../types";
import { now } from "../utils";
import { CollectionService } from "./collectionService";
import { medicineService } from "./medicine.service";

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
      // BUG FIX: Read from database (source of truth), not from JSON collection.
      const [rows] = await db.query('SELECT * FROM medicines WHERE id = ?', [item.medicineId]);
      const medicines = rows as any[];
      const medicine = medicines[0];

      if (!medicine || medicines.length === 0) {
        throw new Error(`Obat ${item.medicineName} tidak ditemukan.`)
      }
      if (medicine.stock < item.quantity) {
        throw new Error(`Stok ${medicine.name} tidak cukup. Tersedia: ${medicine.stock}, diminta: ${item.quantity}.`)
      }
      const nextStock = medicine.stock - item.quantity
      // BUG FIX: Update stock in the database, not the JSON file.
      await medicineService.update(medicine.id, {
        stock: nextStock,
        // Status akan di-handle oleh logic di dalam medicineService.update jika ada.
        // Jika tidak, kita bisa tambahkan di sini.
      });

      // FITUR BARU: Mencatat pergerakan stok untuk audit trail
      const stockMovementQuery = `
        INSERT INTO stock_movements (medicineId, quantityChange, reason, referenceId, notes)
        VALUES (?, ?, ?, ?, ?)
      `;
      await db.query(stockMovementQuery, [
        item.medicineId,
        -item.quantity, // Kuantitas negatif karena stok keluar
        'dispense',
        request.id, // ID dari pharmacy_requests
        `Dispensed for patient: ${request.patientName}`
      ]);
    }
  }
}
