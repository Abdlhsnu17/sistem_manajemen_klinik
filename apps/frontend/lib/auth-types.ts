import type { User } from "../../backend/src/types"

export type {
  Appointment,
  AuditLog,
  Bed,
  BillingRecord,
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
  LabOrder,
  LabResult,
  MedicalEquipment,
  MedicalRecord,
  Medicine,
  MedicineBatch,
  Patient,
  PatientNotification,
  PaymentMethod,
  PaymentRecord,
  PharmacyRequest,
  Prescription,
  RadiologyOrder,
  ReceiveBatchPayload,
  Referral,
  ReferralDirection,
  ReferralFacility,
  ReferralStatus,
  SatisfactionSurvey,
  Service,
  StockAdjustmentPayload,
  StockMovement,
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
  serviceDetails?: string
  category: string
  date: string
  visitDate?: string
  treatment: string
  medicines: string[]
  serviceCost: number
  medicineCost: number
  total: number
  totalAmount?: number
}
