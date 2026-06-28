export const USER_ROLES = [
  "super-admin",
  "admin",
  "admin-ruangan",
  "dokter",
  "bidan",
  "perawat",
  "apoteker",
  "analis-lab",
  "resepsionis",
  "kasir",
  "manajemen",
  "pasien",
] as const

export type UserRole = (typeof USER_ROLES)[number]

export interface User {
  id: string
  username: string
  name: string
  email: string
  role: UserRole
  password: string
  avatarUrl?: string
  createdAt: string
}

export interface Patient {
  id: string
  noRM: string
  nik: string
  name: string
  birthDate: string
  gender: "Laki-laki" | "Perempuan"
  address: string
  phone: string
  email?: string
  bloodType?: "A" | "B" | "AB" | "O" | ""
  allergies?: string
  emergencyContact?: string
  emergencyPhone?: string
  createdAt: string
  updatedAt: string
}

export interface Doctor {
  id: string
  name: string
  specialization: string
  phone: string
  email: string
  schedules: DoctorSchedule[]
  status: "Aktif" | "Tidak Aktif"
  createdAt: string
}

export interface DoctorSchedule {
  day: string
  startTime: string
  endTime: string
}

export interface Service {
  id: string
  name: string
  category: "Konsultasi" | "Pemeriksaan" | "Tindakan" | "Laboratorium" | "Radiologi"
  price: number
  duration: number
  description: string
  status: "Aktif" | "Tidak Aktif"
}

export interface ClinicSetting {
  id: string
  name: string
  address: string
  phone: string
  email: string
  operationalHours: string
  description: string
  createdAt: string
  updatedAt: string
}

export interface Appointment {
  id: string
  patientId: string
  patientName: string
  doctorId: string
  doctorName: string
  serviceId: string
  serviceName: string
  serviceIds: string[]
  serviceNames: string[]
  date: string
  time: string
  status: "Menunggu" | "Dipanggil" | "Diperiksa" | "Selesai" | "Batal"
  queueNumber: number
  notes?: string
  triage?: NursingTriage
  createdAt: string
}

export type ClinicalDecision =
  | "outpatient-discharge"
  | "prescription"
  | "referral"
  | "observation"
  | "inpatient-required"

export interface MedicalRecord {
  id: string
  patientId: string
  appointmentId: string
  doctorId: string
  doctorName: string
  date: string
  diagnosis: string
  symptoms: string
  treatment: string
  prescription?: Prescription[]
  equipmentsUsed?: EquipmentUsage[]
  vitalSigns?: VitalSigns
  clinicalDecision?: ClinicalDecision
  referralDestination?: string
  observationNotes?: string
  notes?: string
  createdAt: string
}

export interface LabResult {
  id: string
  patientId: string
  testName: string
  resultValue: string
  unit?: string
  notes?: string
  performedAt: string
  createdAt: string
}

export type PaymentMethod =
  | "tunai"
  | "transfer-himbara"
  | "qris"

export interface PaymentRecord {
  id: string
  medicalRecordId: string
  patientId: string
  amount: number
  method: PaymentMethod
  notes?: string
  createdAt: string
  paidAt: string
}

export type DocumentCategory =
  | "laporan-barang-masuk"
  | "berita-surat-masuk"
  | "komunikasi-antar-unit"
  | "lainnya"

export interface DocumentUpload {
  id: string
  title: string
  category: DocumentCategory
  description?: string
  filename: string
  originalName: string
  mimeType: string
  size: number
  uploadedAt: string
  uploader?: string
  createdAt: string
  updatedAt: string
}

export interface Prescription {
  medicineId: string
  medicineName: string
  dosage: string
  frequency: string
  duration: string
  quantity: number
  notes?: string
}

export interface EquipmentUsage {
  equipmentId: string
  equipmentName: string
  usageNotes?: string
}

export interface VitalSigns {
  bloodPressure?: string
  heartRate?: string
  temperature?: string
  weight?: string
  height?: string
  respiratoryRate?: string
}

export interface NursingTriage {
  vitalSigns: VitalSigns
  complaints?: string
  notes?: string
  nurseName?: string
  recordedAt: string
}

export interface QueueStats {
  totalToday: number
  waiting: number
  inProgress: number
  completed: number
  cancelled: number
}

export interface Medicine {
  id: string
  code: string
  name: string
  genericName: string
  category: "Obat Bebas" | "Obat Bebas Terbatas" | "Obat Keras" | "Obat Narkotika"
  form: "Tablet" | "Kapsul" | "Sirup" | "Injeksi" | "Salep" | "Tetes" | "Inhaler"
  unit: string
  stock: number
  minStock: number
  price: number
  manufacturer: string
  expiryDate: string
  description?: string
  status: "Tersedia" | "Stok Rendah" | "Habis"
  createdAt: string
  updatedAt: string
  lastStockOpname?: string
  stockOpnameNotes?: string
}

export interface MedicalEquipment {
  id: string
  code: string
  name: string
  category: "Diagnostik" | "Terapeutik" | "Bedah" | "Sterilisasi" | "Monitoring" | "Lainnya"
  brand: string
  model: string
  quantity: number
  condition: "Baik" | "Perlu Perbaikan" | "Rusak"
  location: string
  purchaseDate: string
  lastMaintenanceDate?: string
  nextMaintenanceDate?: string
  notes?: string
  status: "Tersedia" | "Digunakan" | "Dalam Perawatan" | "Tidak Aktif"
  createdAt: string
  updatedAt: string
}

export interface PharmacyRequest {
  id: string
  medicalRecordId: string
  patientId: string
  patientName: string
  doctorId?: string
  doctorName?: string
  items?: Prescription[]
  prescription?: Prescription[]
  status: "requested" | "processing" | "fulfilled" | "cancelled" | "pending" | "verified" | "dispensed"
  verificationNotes?: string
  dispensingNotes?: string
  requestedAt: string
  updatedAt: string
}

export interface InsuranceProfile {
  id: string
  patientId: string
  patientName: string
  provider: "bpjs" | "asuransi-swasta"
  policyNumber: string
  planName: string
  validUntil: string
  rateMultiplier: number
  coverageNotes?: string
  lastVerifiedAt?: string
  createdAt: string
  updatedAt: string
}

export interface InsuranceBridgeMember {
  id: string
  participantNumber: string
  name: string
  facility: string
  status: "aktif" | "non-aktif"
  coverageLevel: "primer" | "sekunder"
  lastClaimDate: string
}

export interface Bed {
  id: string
  bedNumber: string
  ward: string
  status: "available" | "occupied" | "cleaning" | "maintenance"
  lastCleanedAt: string
  assignedPatientId?: string | null
}

export interface InpatientAdmission {
  id: string
  patientId: string
  patientName: string
  bedId: string
  bedNumber: string
  ward: string
  admittedAt: string
  expectedDischarge?: string
  status: "ongoing" | "discharged" | "pending" | "referred" | "deceased"
  attendingDoctorId?: string
  attendingDoctorName?: string
  notes?: string
  dischargedAt?: string
  dischargeDisposition?: "discharged" | "referred" | "deceased"
  medicalRecordId?: string
  updatedAt: string
}

export interface DoctorVisitNote {
  id: string
  admissionId: string
  doctorId: string
  doctorName: string
  date: string
  note: string
  updatedAt: string
}

export interface PatientNotification {
  id: string
  patientId: string
  patientName: string
  channel: "sms" | "whatsapp" | "email"
  message: string
  targetAt: string
  status: "pending" | "sent"
  createdAt: string
  updatedAt: string
}

export interface SatisfactionSurvey {
  id: string
  patientId: string
  patientName: string
  rating: number
  comments?: string
  submittedAt: string
}

export interface PasswordResetRequest {
  id: string
  userId: string
  email: string
  token: string
  expiresAt: string
  used: boolean
  createdAt: string
}
