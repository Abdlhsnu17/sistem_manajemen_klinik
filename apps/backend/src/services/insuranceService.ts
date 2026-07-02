import { CollectionService } from "./collectionService"
import { now } from "../utils"
import type { InsuranceProfile, InsuranceBridgeMember } from "../types"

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
    return CollectionService.createItem("insuranceProfiles", payload)
  }

  static async updateProfile(id: string, data: Partial<InsuranceProfile>) {
    return CollectionService.updateItem("insuranceProfiles", id, {
      ...data,
      updatedAt: now(),
    })
  }

  static async deleteProfile(id: string) {
    return CollectionService.deleteItem("insuranceProfiles", id)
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
