import { CollectionService } from "./collectionService"
import { now } from "../utils"
import type { PatientNotification, SatisfactionSurvey } from "../types"

export class CommunicationService {
  static async listNotifications() {
    return CollectionService.list("patientNotifications")
  }

  static async createNotification(data: Partial<PatientNotification>) {
    return CollectionService.createItem("patientNotifications", {
      ...data,
      status: data.status ?? "pending",
      createdAt: data.createdAt ?? now(),
      updatedAt: now(),
    })
  }

  static async markAsSent(id: string) {
    return CollectionService.updateItem("patientNotifications", id, { status: "sent", updatedAt: now() })
  }

  static async listSurveys() {
    return CollectionService.list("satisfactionSurveys")
  }

  static async submitSurvey(data: Partial<SatisfactionSurvey>) {
    return CollectionService.createItem("satisfactionSurveys", {
      ...data,
      submittedAt: data.submittedAt ?? now(),
    })
  }
}
