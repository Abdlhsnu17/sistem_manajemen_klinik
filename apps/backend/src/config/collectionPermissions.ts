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

const CLINICAL_READERS: Role[] = [
  ...ALL_STAFF,
  "kasir",
  "manajemen",
]

export const collectionPermissions: Record<CollectionName, CollectionPermission> = {
  users: { read: ["admin", "super-admin"], write: ["admin", "super-admin"] },
  documents: { read: ["admin", "admin-ruangan", "super-admin"], write: ["admin", "admin-ruangan", "super-admin"] },
  patients: { read: ["admin", "admin-ruangan", "dokter", "bidan", "perawat", "analis-lab", "resepsionis", "kasir", "manajemen"], write: ["admin", "admin-ruangan", "resepsionis", "dokter", "bidan", "perawat"] },
  doctors: { read: [...CLINICAL_READERS, "pasien"], write: ["admin"] },
  services: { read: [...CLINICAL_READERS, "pasien"], write: ["admin"] },
  appointments: {
    read: ["admin", "admin-ruangan", "resepsionis", "dokter", "bidan", "perawat", "kasir", "manajemen"],
    write: ["admin", "admin-ruangan", "resepsionis", "dokter", "bidan", "perawat"],
  },
  medicalRecords: {
    read: ["admin", "admin-ruangan", "dokter", "bidan", "perawat", "analis-lab", "apoteker", "kasir", "manajemen"],
    write: ["admin", "admin-ruangan", "dokter", "bidan"],
  },
  medicines: { read: ["admin", "admin-ruangan", "apoteker", "dokter", "bidan", "perawat", "kasir", "manajemen"], write: ["admin", "admin-ruangan", "apoteker"] },
  medicalEquipments: {
    read: ["admin", "admin-ruangan", "perawat", "dokter", "bidan", "manajemen"],
    write: ["admin", "admin-ruangan"],
  },
  labOrders: {
    read: ["admin", "admin-ruangan", "analis-lab", "dokter", "bidan", "perawat", "manajemen"],
    write: ["admin", "admin-ruangan", "dokter", "bidan", "analis-lab"],
  },
  labResults: {
    read: ["admin", "admin-ruangan", "analis-lab", "dokter", "bidan", "perawat", "manajemen"],
    write: ["admin", "admin-ruangan", "analis-lab"],
  },
  radiologyOrders: {
    read: ["admin", "admin-ruangan", "dokter", "bidan", "perawat", "manajemen"],
    write: ["admin", "admin-ruangan", "dokter", "bidan", "perawat"],
  },
  clinicalDocuments: {
    read: ["admin", "admin-ruangan", "dokter", "bidan", "perawat", "resepsionis", "manajemen"],
    write: ["admin", "admin-ruangan", "dokter", "bidan", "resepsionis"],
  },
  payments: { read: CLINICAL_READERS, write: ["admin", "admin-ruangan", "resepsionis", "kasir"] },
  billingRecords: {
    read: CLINICAL_READERS,
    write: ["admin", "admin-ruangan", "resepsionis", "kasir"],
  },
  passwordResetRequests: { read: ["admin"], write: ["admin"] },
  pharmacyRequests: { read: ["admin", "admin-ruangan", "apoteker", "dokter", "bidan", "perawat", "kasir", "manajemen"], write: ["admin", "admin-ruangan", "apoteker"] },
  insuranceProfiles: { read: ["admin", "admin-ruangan", "resepsionis", "dokter", "bidan", "kasir"], write: ["admin", "admin-ruangan", "resepsionis"] },
  insuranceBridgeMembers: { read: ["admin", "admin-ruangan", "resepsionis", "kasir"], write: ["admin", "admin-ruangan"] },
  beds: { read: ["admin", "admin-ruangan", "perawat", "dokter", "bidan", "manajemen"], write: ["admin", "admin-ruangan", "perawat"] },
  inpatientAdmissions: {
    read: ["admin", "admin-ruangan", "perawat", "dokter", "bidan", "manajemen"],
    write: ["admin", "admin-ruangan", "perawat", "dokter", "bidan"],
  },
  doctorVisitNotes: { read: ["admin", "admin-ruangan", "dokter", "bidan", "perawat", "manajemen"], write: ["admin", "admin-ruangan", "dokter", "bidan"] },
  patientNotifications: { read: ["admin", "admin-ruangan", "resepsionis"], write: ["admin", "admin-ruangan", "resepsionis"] },
  satisfactionSurveys: { read: ["admin", "admin-ruangan", "resepsionis", "pasien", "manajemen"], write: ["admin", "admin-ruangan", "resepsionis", "pasien"] },
  clinicSettings: { read: [...CLINICAL_READERS, "pasien"], write: ["admin"] },
  auditLogs: { read: ["admin", "super-admin", "manajemen"], write: ["admin", "super-admin"] },
}
