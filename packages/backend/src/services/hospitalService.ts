import { CollectionService } from "./collectionService"
import { now } from "../utils"
import type { Bed, DoctorVisitNote, InpatientAdmission } from "../types"

export class HospitalService {
  static async listBeds() {
    return CollectionService.list("beds")
  }

  static async updateBed(id: string, payload: Partial<Bed>) {
    return CollectionService.updateItem("beds", id, { ...payload, lastCleanedAt: payload.lastCleanedAt ?? now() })
  }

  static async listAdmissions() {
    return CollectionService.list("inpatientAdmissions")
  }

  static async createAdmission(data: Partial<InpatientAdmission>) {
    return CollectionService.createItem("inpatientAdmissions", {
      ...data,
      status: data.status ?? "pending",
      admittedAt: data.admittedAt ?? now(),
      updatedAt: now(),
    })
  }

  static async updateAdmission(admissionId: string, payload: Partial<InpatientAdmission>) {
    const admission = await CollectionService.findById("inpatientAdmissions", admissionId)
    if (!admission) return null

    const desiredBedId = payload.bedId ?? admission.bedId ?? ""
    if (desiredBedId && desiredBedId !== admission.bedId) {
      const targetBed = await CollectionService.findById("beds", desiredBedId)
      if (!targetBed) {
        throw new Error("Tempat tidur tidak ditemukan")
      }
      if (targetBed.status !== "available") {
        throw new Error("Tempat tidur tidak tersedia")
      }
    }

    if (admission.bedId && admission.bedId !== desiredBedId) {
      await CollectionService.updateItem("beds", admission.bedId, {
        status: "available",
        assignedPatientId: null,
      })
    }

    let updatedBed: Bed | null = null
    if (desiredBedId && desiredBedId !== admission.bedId) {
      updatedBed = await CollectionService.updateItem("beds", desiredBedId, {
        status: "occupied",
        assignedPatientId: admission.patientId,
      })
    }

    const updatedAdmission = await CollectionService.updateItem("inpatientAdmissions", admissionId, {
      ...payload,
      bedId: desiredBedId,
    })

    return { admission: updatedAdmission, bed: updatedBed }
  }

  static async dischargeAdmission(admissionId: string) {
    const admission = await CollectionService.findById("inpatientAdmissions", admissionId)
    if (!admission) return null

    const updatedAdmission = await CollectionService.updateItem("inpatientAdmissions", admissionId, {
      status: "discharged",
      dischargedAt: now(),
    })

    let updatedBed: Bed | null = null
    if (admission.bedId) {
      updatedBed = await CollectionService.updateItem("beds", admission.bedId, {
        status: "available",
        assignedPatientId: null,
      })
    }

    return { admission: updatedAdmission, bed: updatedBed }
  }

  static async deleteAdmission(admissionId: string) {
    const admission = await CollectionService.findById("inpatientAdmissions", admissionId)
    if (!admission) return false

    if (admission.bedId) {
      await CollectionService.updateItem("beds", admission.bedId, {
        status: "available",
        assignedPatientId: null,
      })
    }

    return CollectionService.deleteItem("inpatientAdmissions", admissionId)
  }

  static async addVisitNote(payload: Partial<DoctorVisitNote>) {
    return CollectionService.createItem("doctorVisitNotes", {
      ...payload,
      date: payload.date ?? new Date().toISOString().split("T")[0],
      updatedAt: now(),
    })
  }

  static async updateVisitNote(noteId: string, payload: Partial<DoctorVisitNote>) {
    const note = await CollectionService.findById("doctorVisitNotes", noteId)
    if (!note) return null

    return CollectionService.updateItem("doctorVisitNotes", noteId, {
      ...payload,
    })
  }

  static async deleteVisitNote(noteId: string) {
    const note = await CollectionService.findById("doctorVisitNotes", noteId)
    if (!note) return false
    return CollectionService.deleteItem("doctorVisitNotes", noteId)
  }

  static async listVisitNotes(admissionId?: string) {
    const notes = await CollectionService.list("doctorVisitNotes")
    return admissionId ? notes.filter((note) => note.admissionId === admissionId) : notes
  }
}
