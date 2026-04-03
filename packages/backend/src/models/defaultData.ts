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

const timestamp = new Date().toISOString()

const defaultUsers: User[] = []

const defaultPatients: Patient[] = [
  {
    id: "patient-1",
    noRM: "RM2407001",
    nik: "3274012201010001",
    name: "Rina Aditya",
    birthDate: "1990-07-12",
    gender: "Perempuan",
    address: "Jl. Melati No. 45, Tebet, Jakarta Selatan",
    phone: "081212121212",
    email: "rina.aditya@example.com",
    bloodType: "A",
    allergies: "Alergi seafood",
    createdAt: timestamp,
    updatedAt: timestamp,
  },
  {
    id: "patient-2",
    noRM: "RM2407002",
    nik: "3274012201020002",
    name: "Agus Pratama",
    birthDate: "1985-11-02",
    gender: "Laki-laki",
    address: "Jl. Bambu Apus No. 9, Pondok Gede",
    phone: "081298765432",
    email: "agus.pratama@example.com",
    bloodType: "O",
    createdAt: timestamp,
    updatedAt: timestamp,
  },
]

const defaultDoctors: Doctor[] = [
  {
    id: "doctor-1",
    name: "Dr. Ahmad Setiawan, Sp.PD",
    specialization: "Penyakit Dalam",
    phone: "081234567890",
    email: "dr.ahmad@kliniksehat.com",
    schedules: [
      { day: "Senin", startTime: "08:00", endTime: "12:00" },
      { day: "Rabu", startTime: "08:00", endTime: "12:00" },
      { day: "Jumat", startTime: "08:00", endTime: "12:00" },
    ],
    status: "Aktif",
    createdAt: timestamp,
  },
  {
    id: "doctor-2",
    name: "Dr. Dewi Kartika, Sp.A",
    specialization: "Anak",
    phone: "081234567891",
    email: "dr.dewi@kliniksehat.com",
    schedules: [
      { day: "Selasa", startTime: "09:00", endTime: "14:00" },
      { day: "Kamis", startTime: "09:00", endTime: "14:00" },
      { day: "Sabtu", startTime: "09:00", endTime: "12:00" },
    ],
    status: "Aktif",
    createdAt: timestamp,
  },
]

const defaultServices: Service[] = [
  {
    id: "service-1",
    name: "Konsultasi Umum",
    category: "Konsultasi",
    price: 75000,
    duration: 15,
    description: "Konsultasi dengan dokter umum",
    status: "Aktif",
  },
  {
    id: "service-2",
    name: "Pemeriksaan Darah Lengkap",
    category: "Laboratorium",
    price: 250000,
    duration: 30,
    description: "Pemeriksaan darah lengkap termasuk hemoglobin, leukosit, trombosit",
    status: "Aktif",
  },
  {
    id: "service-3",
    name: "Suntik Vitamin",
    category: "Tindakan",
    price: 100000,
    duration: 15,
    description: "Injeksi vitamin untuk meningkatkan daya tahan tubuh",
    status: "Aktif",
  },
]

const defaultAppointments: Appointment[] = [
  {
    id: "appointment-1",
    patientId: "patient-1",
    patientName: "Rina Aditya",
    doctorId: "doctor-1",
    doctorName: "Dr. Ahmad Setiawan, Sp.PD",
    serviceId: "service-1",
    serviceName: "Konsultasi Umum",
    serviceIds: ["service-1"],
    serviceNames: ["Konsultasi Umum"],
    date: new Date().toISOString().split("T")[0],
    time: "09:00",
    status: "Menunggu",
    queueNumber: 1,
    notes: "Konsultasi keluhan demam ringan",
    createdAt: timestamp,
  },
]

const defaultMedicalRecords: MedicalRecord[] = [
  {
    id: "record-1",
    patientId: "patient-1",
    appointmentId: "appointment-1",
    doctorId: "doctor-1",
    doctorName: "Dr. Ahmad Setiawan, Sp.PD",
    date: new Date().toISOString().split("T")[0],
    diagnosis: "Demam ringan",
    symptoms: "Demam, sakit kepala, badan panas",
    treatment: "Istirahat, minum larutan oralit, dan kontrol kembali 3 hari",
    notes: "Perlu pantau suhu setiap 6 jam",
    prescription: [
      {
        medicineId: "med-1",
        medicineName: "Paracetamol 500mg",
        dosage: "1 tablet",
        frequency: "3x sehari",
        duration: "3 hari",
        quantity: 6,
      },
    ],
    equipmentsUsed: [
      {
        equipmentId: "equip-1",
        equipmentName: "Stetoskop",
        usageNotes: "Pemeriksaan paru-paru",
      },
    ],
    vitalSigns: {
      bloodPressure: "120/80",
      heartRate: "88",
      temperature: "37.8",
      respiratoryRate: "18",
    },
    createdAt: timestamp,
  },
]

const defaultMedicines: Medicine[] = [
  {
    id: "med-1",
    code: "OBT001",
    name: "Paracetamol 500mg",
    genericName: "Paracetamol",
    category: "Obat Bebas",
    form: "Tablet",
    unit: "Strip (10 tablet)",
    stock: 150,
    minStock: 50,
    price: 5000,
    manufacturer: "Kimia Farma",
    expiryDate: "2027-12-31",
    status: "Tersedia",
    createdAt: timestamp,
    updatedAt: timestamp,
    lastStockOpname: timestamp,
    stockOpnameNotes: "Stok divalidasi setelah kunjungan pasien"
  },
  {
    id: "med-2",
    code: "OBT002",
    name: "Amoxicillin 500mg",
    genericName: "Amoxicillin",
    category: "Obat Keras",
    form: "Kapsul",
    unit: "Strip (10 kapsul)",
    stock: 80,
    minStock: 30,
    price: 15000,
    manufacturer: "Sanbe Farma",
    expiryDate: "2026-06-30",
    status: "Tersedia",
    createdAt: timestamp,
    updatedAt: timestamp,
    lastStockOpname: timestamp,
    stockOpnameNotes: "Sediaan antibiotik sering dipantau"
  },
]

const defaultPharmacyRequests: PharmacyRequest[] = [
  {
    id: "phar-1",
    medicalRecordId: "record-1",
    patientId: "patient-1",
    patientName: "Rina Aditya",
    doctorId: "doctor-1",
    doctorName: "Dr. Ahmad Setiawan, Sp.PD",
    prescription: [
      {
        medicineId: "med-1",
        medicineName: "Paracetamol 500mg",
        dosage: "1 tablet",
        frequency: "3x sehari",
        duration: "3 hari",
        quantity: 6,
      },
    ],
    status: "pending",
    requestedAt: timestamp,
    updatedAt: timestamp,
  },
]

const defaultInsuranceProfiles: InsuranceProfile[] = [
  {
    id: "ins-1",
    patientId: "patient-1",
    patientName: "Rina Aditya",
    provider: "bpjs",
    policyNumber: "0001-123456789",
    planName: "Program BPJS Kesehatan",
    validUntil: new Date(new Date().setFullYear(new Date().getFullYear() + 1)).toISOString().split("T")[0],
    rateMultiplier: 0.8,
    coverageNotes: "Klaim primer untuk tindakan rawat jalan",
    lastVerifiedAt: timestamp,
    createdAt: timestamp,
    updatedAt: timestamp,
  },
]

const defaultInsuranceBridgeMembers: InsuranceBridgeMember[] = [
  {
    id: "bridge-1",
    participantNumber: "000123456789",
    name: "Rina Aditya",
    facility: "Klinik Sehat Abdi",
    status: "aktif",
    coverageLevel: "primer",
    lastClaimDate: timestamp,
  },
]

const defaultBeds: Bed[] = [
  {
    id: "bed-1",
    bedNumber: "A201",
    ward: "Kamar 1 - Ward A",
    status: "available",
    lastCleanedAt: timestamp,
  },
  {
    id: "bed-2",
    bedNumber: "A202",
    ward: "Kamar 1 - Ward A",
    status: "occupied",
    lastCleanedAt: new Date().toISOString(),
    assignedPatientId: "patient-2",
  },
]

const defaultInpatientAdmissions: InpatientAdmission[] = [
  {
    id: "adm-1",
    patientId: "patient-2",
    patientName: "Agus Pratama",
    bedId: "bed-2",
    bedNumber: "A202",
    ward: "Kamar 1 - Ward A",
    admittedAt: timestamp,
    status: "ongoing",
    attendingDoctorId: "doctor-1",
    attendingDoctorName: "Dr. Ahmad Setiawan, Sp.PD",
    notes: "Pemantauan pasca rawat jalan",
    updatedAt: timestamp,
  },
]

const defaultDoctorVisitNotes: DoctorVisitNote[] = [
  {
    id: "visit-1",
    admissionId: "adm-1",
    doctorId: "doctor-1",
    doctorName: "Dr. Ahmad Setiawan, Sp.PD",
    date: timestamp.split("T")[0],
    note: "Pasien stabil, lanjut observasi dan fisioterapi ringan",
    updatedAt: timestamp,
  },
]

const defaultPatientNotifications: PatientNotification[] = [
  {
    id: "notice-1",
    patientId: "patient-1",
    patientName: "Rina Aditya",
    channel: "whatsapp",
    message: "Pengingat kontrol 3 hari untuk evaluasi demam",
    targetAt: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString(),
    status: "pending",
    createdAt: timestamp,
    updatedAt: timestamp,
  },
]

const defaultSatisfactionSurveys: SatisfactionSurvey[] = [
  {
    id: "survey-1",
    patientId: "patient-1",
    patientName: "Rina Aditya",
    rating: 4,
    comments: "Staf ramah, ada sedikit antrean",
    submittedAt: timestamp,
  },
]

const defaultMedicalEquipments: MedicalEquipment[] = [
  {
    id: "equip-1",
    code: "ALT001",
    name: "Stetoskop",
    category: "Diagnostik",
    brand: "Littmann",
    model: "Classic III",
    quantity: 5,
    condition: "Baik",
    location: "Ruang Periksa 1",
    purchaseDate: "2024-01-15",
    lastMaintenanceDate: "2025-06-01",
    nextMaintenanceDate: "2026-06-01",
    status: "Tersedia",
    createdAt: timestamp,
    updatedAt: timestamp,
  },
  {
    id: "equip-2",
    code: "ALT002",
    name: "Tensimeter Digital",
    category: "Diagnostik",
    brand: "Omron",
    model: "HEM-7156",
    quantity: 3,
    condition: "Baik",
    location: "Ruang Periksa 1",
    purchaseDate: "2024-03-20",
    lastMaintenanceDate: "2025-03-20",
    nextMaintenanceDate: "2026-03-20",
    status: "Tersedia",
    createdAt: timestamp,
    updatedAt: timestamp,
  },
]

const defaultLabResults: LabResult[] = [
  {
    id: "lab-1",
    patientId: "patient-1",
    testName: "Complete Blood Count",
    resultValue: "Normal",
    unit: "",
    performedAt: new Date().toISOString(),
    createdAt: timestamp,
  },
]

const defaultPayments: PaymentRecord[] = [
  {
    id: "payment-1",
    medicalRecordId: "record-1",
    patientId: "patient-1",
    amount: 125000,
    method: "tunai",
    notes: "Pembayaran di loket",
    createdAt: timestamp,
    paidAt: timestamp,
  },
]

const defaultDocuments: DocumentUpload[] = []

const defaultClinicSettings: ClinicSetting[] = [
  {
    id: "clinic-settings-default",
    name: "Klinik Anda",
    address: "Jl. Kesehatan No. 123, Jakarta Selatan",
    phone: "021-12345678",
    email: "info@kliniksehat.com",
    operationalHours: "Senin - Sabtu: 08:00 - 20:00",
    description: "Klinik kesehatan terpercaya dengan layanan profesional dan peralatan modern.",
    createdAt: timestamp,
    updatedAt: timestamp,
  },
]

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
