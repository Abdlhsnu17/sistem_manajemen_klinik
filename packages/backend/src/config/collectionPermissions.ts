import type { CollectionName } from "../models/defaultData"
import type { User } from "../types"

type Role = User["role"]

interface CollectionPermission {
  read: Role[]
  write: Role[]
}

const ALL_STAFF: Role[] = [
  "admin",
  "admin-ruangan",
  "dokter",
  "bidan",
  "perawat",
  "apoteker",
  "analis-lab",
  "resepsionis",
]

export const collectionPermissions: Record<CollectionName, CollectionPermission> = {
  users: { read: ["admin"], write: ["admin"] },
  documents: { read: ["admin", "admin-ruangan", "resepsionis"], write: ["admin", "admin-ruangan"] },
  patients: { read: ALL_STAFF, write: ["admin", "resepsionis", "dokter", "bidan", "perawat"] },
  doctors: { read: [...ALL_STAFF, "pasien"], write: ["admin"] },
  services: { read: [...ALL_STAFF, "pasien"], write: ["admin"] },
  appointments: {
    read: ["admin", "resepsionis", "dokter", "bidan", "perawat"],
    write: ["admin", "resepsionis", "dokter", "bidan", "perawat"],
  },
  medicalRecords: {
    read: ["admin", "dokter", "bidan", "perawat", "analis-lab", "apoteker"],
    write: ["admin", "dokter", "bidan"],
  },
  medicines: { read: ["admin", "apoteker", "dokter", "bidan", "perawat"], write: ["admin", "apoteker"] },
  medicalEquipments: {
    read: ["admin", "admin-ruangan", "perawat", "dokter"],
    write: ["admin", "admin-ruangan"],
  },
  labResults: {
    read: ["admin", "analis-lab", "dokter", "bidan", "perawat"],
    write: ["admin", "analis-lab"],
  },
  payments: { read: ["admin", "resepsionis"], write: ["admin", "resepsionis"] },
  passwordResetRequests: { read: ["admin"], write: ["admin"] },
  pharmacyRequests: { read: ["admin", "apoteker", "dokter", "bidan"], write: ["admin", "apoteker"] },
  insuranceProfiles: { read: ["admin", "resepsionis", "dokter", "bidan"], write: ["admin", "resepsionis"] },
  insuranceBridgeMembers: { read: ["admin", "resepsionis"], write: ["admin"] },
  beds: { read: ["admin", "admin-ruangan", "perawat", "dokter", "bidan"], write: ["admin", "admin-ruangan", "perawat"] },
  inpatientAdmissions: {
    read: ["admin", "admin-ruangan", "perawat", "dokter", "bidan"],
    write: ["admin", "admin-ruangan", "perawat", "dokter", "bidan"],
  },
  doctorVisitNotes: { read: ["admin", "dokter", "bidan", "perawat"], write: ["admin", "dokter", "bidan"] },
  patientNotifications: { read: ["admin", "resepsionis"], write: ["admin", "resepsionis"] },
  satisfactionSurveys: { read: ["admin", "resepsionis"], write: ["admin", "resepsionis", "pasien"] },
  clinicSettings: { read: [...ALL_STAFF, "pasien"], write: ["admin"] },
}
