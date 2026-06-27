import type {
  Appointment,
  Bed,
  ClinicSetting,
  Doctor,
  DoctorVisitNote,
  DocumentUpload,
  InpatientAdmission,
  InsuranceBridgeMember,
  InsuranceProfile,
  LabResult,
  MedicalEquipment,
  MedicalRecord,
  Medicine,
  Patient,
  PaymentRecord,
  PharmacyRequest,
  PatientNotification,
  SatisfactionSurvey,
  Service,
  User,
} from "../types"

const defaultUsers: User[] = []
const defaultPatients: Patient[] = []
const defaultDoctors: Doctor[] = []
const defaultServices: Service[] = []
const defaultAppointments: Appointment[] = []
const defaultMedicalRecords: MedicalRecord[] = []
const defaultMedicines: Medicine[] = []
const defaultMedicalEquipments: MedicalEquipment[] = []
const defaultLabResults: LabResult[] = []
const defaultPayments: PaymentRecord[] = []
const defaultPharmacyRequests: PharmacyRequest[] = []
const defaultInsuranceProfiles: InsuranceProfile[] = []
const defaultInsuranceBridgeMembers: InsuranceBridgeMember[] = []
const defaultBeds: Bed[] = []
const defaultInpatientAdmissions: InpatientAdmission[] = []
const defaultDoctorVisitNotes: DoctorVisitNote[] = []
const defaultPatientNotifications: PatientNotification[] = []
const defaultSatisfactionSurveys: SatisfactionSurvey[] = []
const defaultDocuments: DocumentUpload[] = []
const defaultClinicSettings: ClinicSetting[] = []

export const defaultData = {
  users: defaultUsers,
  patients: defaultPatients,
  doctors: defaultDoctors,
  services: defaultServices,
  appointments: defaultAppointments,
  medicalRecords: defaultMedicalRecords,
  medicines: defaultMedicines,
  medicalEquipments: defaultMedicalEquipments,
  labResults: defaultLabResults,
  payments: defaultPayments,
  passwordResetRequests: [],
  pharmacyRequests: defaultPharmacyRequests,
  insuranceProfiles: defaultInsuranceProfiles,
  insuranceBridgeMembers: defaultInsuranceBridgeMembers,
  beds: defaultBeds,
  inpatientAdmissions: defaultInpatientAdmissions,
  doctorVisitNotes: defaultDoctorVisitNotes,
  patientNotifications: defaultPatientNotifications,
  satisfactionSurveys: defaultSatisfactionSurveys,
  documents: defaultDocuments,
  clinicSettings: defaultClinicSettings,
}

export type DefaultData = typeof defaultData
export type CollectionName = keyof DefaultData
