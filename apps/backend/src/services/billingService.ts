import type { BillingRecord, MedicalRecord } from "../types"
import { now } from "../utils"
import { CollectionService } from "./collectionService"

function calculateBillingStatus(total: number, paidAmount: number, hasInsurance = false): BillingRecord["status"] {
  if (total <= 0) return "calculated"
  if (paidAmount >= total) return "paid"
  if (paidAmount > 0) return "partially_paid"
  return hasInsurance ? "claimed_to_insurance" : "waiting_payment"
}

export class BillingService {
  static async getByRecord(medicalRecordId: string) {
    const billings = await CollectionService.list("billingRecords")
    return billings.find((billing) => billing.medicalRecordId === medicalRecordId) ?? null
  }

  static async syncFromMedicalRecord(record: MedicalRecord) {
    const [patients, appointments, services, medicines, payments, insuranceProfiles] = await Promise.all([
      CollectionService.list("patients"),
      CollectionService.list("appointments"),
      CollectionService.list("services"),
      CollectionService.list("medicines"),
      CollectionService.list("payments"),
      CollectionService.list("insuranceProfiles"),
    ])

    const patient = patients.find((item) => item.id === record.patientId)
    const appointment = appointments.find((item) => item.id === record.appointmentId)
    const serviceIds = appointment?.serviceIds?.length
      ? appointment.serviceIds
      : appointment?.serviceId
        ? [appointment.serviceId]
        : []
    const serviceCost = serviceIds.reduce((sum, serviceId) => {
      const service = services.find((item) => item.id === serviceId)
      return sum + (service?.price ?? 0)
    }, 0)

    const medicineCost = (record.prescription ?? []).reduce((sum, prescription) => {
      const medicine = medicines.find((item) => item.id === prescription.medicineId)
      return sum + (medicine?.price ?? 0) * (prescription.quantity ?? 0)
    }, 0)

    const paidAmount = payments
      .filter((payment) => payment.medicalRecordId === record.id)
      .reduce((sum, payment) => sum + payment.amount, 0)
    const insurance = insuranceProfiles.find((item) => item.patientId === record.patientId)
    const grossTotal = serviceCost + medicineCost
    const insuranceCoverage = insurance ? Math.max(0, grossTotal * (1 - Math.min(insurance.rateMultiplier, 1))) : 0
    const total = Math.max(0, grossTotal - insuranceCoverage)

    const payload: Partial<BillingRecord> = {
      medicalRecordId: record.id,
      patientId: record.patientId,
      patientName: patient?.name ?? "Pasien tidak dikenal",
      serviceCost,
      medicineCost,
      labCost: 0,
      inpatientCost: 0,
      equipmentCost: 0,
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
}
