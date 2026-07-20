import type { BillingRecord, MedicalRecord, PaymentRecord, PharmacyRequest } from "../types";
import { now } from "../utils";
import { createHttpError } from "../utils/httpError";
import { CollectionService } from "./collectionService";

const DEFAULT_INPATIENT_DAILY_RATE = 250000
const MS_PER_DAY = 24 * 60 * 60 * 1000

function calculateBillingStatus(total: number, paidAmount: number, hasInsurance = false): BillingRecord["status"] {
  if (total <= 0) return "calculated"
  if (paidAmount >= total) return "paid"
  if (paidAmount > 0) return "partially_paid"
  return hasInsurance ? "claimed_to_insurance" : "waiting_payment"
}

function calculateAdmissionDays(admittedAt?: string, dischargedAt?: string) {
  if (!admittedAt) return 0
  const start = new Date(admittedAt).getTime()
  const end = dischargedAt ? new Date(dischargedAt).getTime() : Date.now()
  if (!Number.isFinite(start) || !Number.isFinite(end) || end < start) return 1
  return Math.max(1, Math.ceil((end - start) / MS_PER_DAY))
}

export class BillingService {
  static async getByRecord(medicalRecordId: string) {
    const billings = await CollectionService.list("billingRecords")
    return billings.find((billing) => billing.medicalRecordId === medicalRecordId) ?? null
  }

  static async syncAll() {
    const records = await CollectionService.list("medicalRecords")
    const synced = []
    for (const record of records) {
      const billing = await this.syncFromMedicalRecord(record)
      if (billing) synced.push(billing)
    }
    return synced
  }

  static async syncFromMedicalRecord(record: MedicalRecord) {
    const [patients, appointments, services, medicines, payments, pharmacyRequests, insuranceProfiles, admissions, equipments] = await Promise.all([
      CollectionService.list("patients"),
      CollectionService.list("appointments"),
      CollectionService.list("services"),
      CollectionService.list("medicines"),
      CollectionService.list("payments"),
      CollectionService.list("pharmacyRequests"),
      CollectionService.list("insuranceProfiles"),
      CollectionService.list("inpatientAdmissions"),
      CollectionService.list("medicalEquipments"),
    ])

    const patient = patients.find((item) => item.id === record.patientId)
    const appointment = appointments.find((item) => item.id === record.appointmentId)
    const serviceIds = appointment?.serviceIds?.length
      ? appointment.serviceIds
      : appointment?.serviceId
        ? [appointment.serviceId]
        : []
    // Kolom DECIMAL MySQL (price, sellPrice, amount, dst.) dikembalikan driver
    // sebagai string agar presisi tidak hilang. Operator "+" pada string
    // melakukan penggabungan teks, bukan penjumlahan, jadi setiap nilai harga
    // harus dibungkus Number(...) sebelum dijumlahkan (lihat insiden total
    // tagihan yang meledak jadi puluhan miliar akibat concatenation ini).
    const serviceCost = serviceIds.reduce((sum, serviceId) => {
      const service = services.find((item) => item.id === serviceId)
      if (!service || service.category === "Laboratorium") return sum
      return sum + Number(service.price ?? 0)
    }, 0)

    const labCost = serviceIds.reduce((sum, serviceId) => {
      const service = services.find((item) => item.id === serviceId)
      if (service?.category !== "Laboratorium") return sum
      return sum + Number(service.price ?? 0)
    }, 0)

    const pharmacyRequest = (pharmacyRequests as PharmacyRequest[]).find((request) => request.medicalRecordId === record.id)
    const dispensedItems = pharmacyRequest && ["dispensed", "fulfilled"].includes(pharmacyRequest.status)
      ? pharmacyRequest.items ?? pharmacyRequest.prescription ?? []
      : []
    const medicineSource = dispensedItems.length > 0 ? dispensedItems : record.prescription ?? []
    const medicineCost = medicineSource.reduce((sum, prescription) => {
      const medicine = medicines.find((item) => item.id === prescription.medicineId)
      return sum + (Number(medicine?.sellPrice ?? medicine?.price ?? 0) * Number(prescription.quantity ?? 0))
    }, 0)

    const equipmentCost = (record.equipmentsUsed ?? []).reduce((sum, usage) => {
      const equipment = equipments.find((item) => item.id === usage.equipmentId)
      const unitCost = Number((equipment as any)?.usageCost ?? (equipment as any)?.price ?? 0)
      return sum + (Number.isFinite(unitCost) ? unitCost : 0)
    }, 0)

    const linkedAdmissions = admissions.filter((admission) =>
      admission.medicalRecordId
        ? admission.medicalRecordId === record.id
        : admission.patientId === record.patientId && record.clinicalDecision === "inpatient-required",
    )
    const inpatientCost = linkedAdmissions.reduce((sum, admission) => {
      const dailyRate = Number((admission as any).dailyRate ?? (admission as any).roomRate ?? DEFAULT_INPATIENT_DAILY_RATE)
      const days = calculateAdmissionDays(admission.admittedAt, admission.dischargedAt)
      return sum + (Number.isFinite(dailyRate) ? dailyRate : DEFAULT_INPATIENT_DAILY_RATE) * days
    }, 0)

    const paidAmount = payments
      .filter((payment) => payment.medicalRecordId === record.id)
      .reduce((sum, payment) => sum + Number(payment.amount ?? 0), 0)
    const insurance = insuranceProfiles.find((item) => item.patientId === record.patientId)
    const grossTotal = serviceCost + medicineCost + labCost + inpatientCost + equipmentCost
    const insuranceCoverage = insurance ? Math.max(0, grossTotal * (1 - Math.min(insurance.rateMultiplier, 1))) : 0
    const total = Math.max(0, grossTotal - insuranceCoverage)

    const payload: Partial<BillingRecord> = {
      medicalRecordId: record.id,
      patientId: record.patientId,
      patientName: patient?.name ?? "Pasien tidak dikenal",
      serviceCost,
      medicineCost,
      labCost,
      inpatientCost,
      equipmentCost,
      adminCost: 0,
      discount: 0,
      insuranceCoverage,
      total,
      paidAmount,
      status: calculateBillingStatus(total, paidAmount, Boolean(insurance)),
      updatedAt: now(),
    }

    const existing = await this.getByRecord(record.id)
    if (existing) {
      return CollectionService.updateItem("billingRecords", existing.id, payload)
    }

    return CollectionService.createItem("billingRecords", {
      ...payload,
      createdAt: now(),
    })
  }

  static async syncByRecordId(medicalRecordId: string) {
    const record = await CollectionService.findById("medicalRecords", medicalRecordId)
    if (!record) return null
    return this.syncFromMedicalRecord(record)
  }

  static async syncByPatientId(patientId: string) {
    const records = await CollectionService.list("medicalRecords")
    const synced = []
    for (const record of records.filter((item) => item.patientId === patientId)) {
      const billing = await this.syncFromMedicalRecord(record)
      if (billing) synced.push(billing)
    }
    return synced
  }

  static async recordPayment(payload: Partial<PaymentRecord>) {
    const amount = Number(payload.amount)
    if (!Number.isFinite(amount) || amount <= 0) {
      throw createHttpError(400, "Jumlah pembayaran harus lebih dari nol.")
    }
    if (!payload.medicalRecordId) {
      throw createHttpError(400, "Rekam medis wajib dipilih.")
    }

    const record = await CollectionService.findById("medicalRecords", payload.medicalRecordId)
    if (!record) {
      throw createHttpError(404, "Rekam medis untuk pembayaran tidak ditemukan.")
    }
    if (payload.patientId && payload.patientId !== record.patientId) {
      throw createHttpError(409, "Pasien pembayaran tidak sesuai dengan rekam medis.")
    }

    const billing = await this.syncFromMedicalRecord(record)
    if (!billing) {
      throw createHttpError(422, "Tagihan belum dapat dibuat untuk rekam medis ini.")
    }

    const remainingAmount = Math.max(0, billing.total - billing.paidAmount)
    if (remainingAmount <= 0) {
      throw createHttpError(409, "Tagihan sudah lunas.")
    }

    const payment = await CollectionService.createItem("payments", {
      ...payload,
      patientId: record.patientId,
      medicalRecordId: record.id,
      amount: Math.min(amount, remainingAmount),
      paidAt: payload.paidAt ?? now(),
    })
    await this.syncByRecordId(record.id)
    return payment
  }

  static async updatePayment(id: string, payload: Partial<PaymentRecord>) {
    const existing = await CollectionService.findById("payments", id)
    if (!existing) return null

    const nextPayment = { ...existing, ...payload }
    const amount = Number(nextPayment.amount)
    if (!Number.isFinite(amount) || amount <= 0) {
      throw createHttpError(400, "Jumlah pembayaran harus lebih dari nol.")
    }

    const record = await CollectionService.findById("medicalRecords", nextPayment.medicalRecordId)
    if (!record) {
      throw createHttpError(404, "Rekam medis untuk pembayaran tidak ditemukan.")
    }
    if (nextPayment.patientId !== record.patientId) {
      throw createHttpError(409, "Pasien pembayaran tidak sesuai dengan rekam medis.")
    }

    const billing = await this.syncFromMedicalRecord(record)
    if (!billing) {
      throw createHttpError(422, "Tagihan belum dapat dibuat untuk rekam medis ini.")
    }

    const paidWithoutCurrentPayment =
      billing.medicalRecordId === existing.medicalRecordId
        ? Math.max(0, billing.paidAmount - existing.amount)
        : billing.paidAmount
    const remainingAmount = Math.max(0, billing.total - paidWithoutCurrentPayment)
    if (remainingAmount <= 0) {
      throw createHttpError(409, "Tagihan sudah lunas.")
    }

    const updated = await CollectionService.updateItem("payments", id, {
      ...payload,
      patientId: record.patientId,
      medicalRecordId: record.id,
      amount: Math.min(amount, remainingAmount),
    })

    if (existing.medicalRecordId !== record.id) {
      await this.syncByRecordId(existing.medicalRecordId)
    }
    await this.syncByRecordId(record.id)
    return updated
  }
}
