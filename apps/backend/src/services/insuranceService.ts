import type { InsuranceProfile } from "../types";
import { now } from "../utils";
import { BillingService } from "./billingService";
import { CollectionService } from "./collectionService";

export class InsuranceService {
  static async listProfiles() {
    return CollectionService.list("insuranceProfiles")
  }

  static async createProfile(data: Partial<InsuranceProfile>) {
    const payload = {
      ...data,
      id: data.id,
      createdAt: data.createdAt ?? now(),
      updatedAt: now(),
    }
    const created = await CollectionService.createItem("insuranceProfiles", payload)
    await BillingService.syncByPatientId(created.patientId)
    return created
  }

  static async updateProfile(id: string, data: Partial<InsuranceProfile>) {
    const existing = await CollectionService.findById("insuranceProfiles", id)
    const updated = await CollectionService.updateItem("insuranceProfiles", id, {
      ...data,
      updatedAt: now(),
    })
    if (existing?.patientId) {
      await BillingService.syncByPatientId(existing.patientId)
    }
    if (updated?.patientId && updated.patientId !== existing?.patientId) {
      await BillingService.syncByPatientId(updated.patientId)
    }
    return updated
  }

  static async deleteProfile(id: string) {
    const existing = await CollectionService.findById("insuranceProfiles", id)
    const deleted = await CollectionService.deleteItem("insuranceProfiles", id)
    if (deleted && existing?.patientId) {
      await BillingService.syncByPatientId(existing.patientId)
    }
    return deleted
  }

  static async listBridgeMembers() {
    return CollectionService.list("insuranceBridgeMembers")
  }

  static async verifyBpjs(participantNumber: string) {
    const members = await this.listBridgeMembers()
    const member = members.find((entry) => entry.participantNumber === participantNumber)
    if (!member) {
      return {
        success: false,
        message: "Nomor peserta tidak terdaftar di sistem bridging",
      }
    }
    return {
      success: true,
      status: member.status,
      facility: member.facility,
      coverageLevel: member.coverageLevel,
      lastClaimDate: member.lastClaimDate,
    }
  }
}
