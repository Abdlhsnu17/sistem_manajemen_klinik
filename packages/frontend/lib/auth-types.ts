import type { User } from "../../backend/src/types"

export type {
  Appointment,
  Bed,
  ClinicalDecision,
  ClinicSetting,
  Doctor,
  DoctorSchedule,
  DoctorVisitNote,
  DocumentCategory,
  DocumentUpload,
  EquipmentUsage,
  InpatientAdmission,
  InsuranceBridgeMember,
  InsuranceProfile,
  LabResult,
  MedicalEquipment,
  MedicalRecord,
  Medicine,
  Patient,
  PatientNotification,
  PaymentMethod,
  PaymentRecord,
  PharmacyRequest,
  Prescription,
  SatisfactionSurvey,
  Service,
  User,
  UserRole,
  VitalSigns,
} from "../../backend/src/types"

export type SafeUser = Omit<User, "password"> & {
  avatar?: string | null
}

export type PaymentSummary = {
  id: string
  patientId: string
  patientName: string
  serviceName: string
  category: string
  date: string
  treatment: string
  medicines: string[]
  serviceCost: number
  medicineCost: number
  total: number
}
