import db from "../config/mysqlClient";
import type { CollectionName, DefaultData } from "./defaultData";
import { DEFAULT_ADMIN_USER, DEFAULT_SUPER_ADMIN_USER, defaultData } from "./defaultData";

type Row = Record<string, any>

const REQUIRED_DEFAULT_USERS = [DEFAULT_SUPER_ADMIN_USER, DEFAULT_ADMIN_USER]

const tableMap: Record<CollectionName, string> = {
  users: "users",
  patients: "patients",
  doctors: "doctors",
  services: "services",
  appointments: "appointments",
  medicalRecords: "medical_records",
  medicines: "medicines",
  medicalEquipments: "medical_equipments",
  labOrders: "lab_orders",
  labResults: "lab_results",
  payments: "payment_records",
  billingRecords: "billing_records",
  passwordResetRequests: "password_reset_requests",
  pharmacyRequests: "pharmacy_requests",
  insuranceProfiles: "insurance_profiles",
  insuranceBridgeMembers: "insurance_bridge_members",
  beds: "beds",
  inpatientAdmissions: "inpatient_admissions",
  doctorVisitNotes: "doctor_visit_notes",
  patientNotifications: "patient_notifications",
  satisfactionSurveys: "satisfaction_surveys",
  documents: "documents",
  clinicSettings: "clinic_settings",
  auditLogs: "audit_logs",
}

const tableColumns: Record<CollectionName, string[]> = {
  users: ["id", "username", "name", "email", "role", "password", "avatarUrl", "createdAt"],
  patients: ["id", "noRM", "nik", "name", "birthDate", "gender", "address", "phone", "email", "bloodType", "allergies", "emergencyContact", "emergencyPhone", "createdAt", "updatedAt"],
  doctors: ["id", "name", "specialization", "phone", "email", "status", "createdAt"],
  services: ["id", "name", "category", "price", "duration", "description", "status"],
  appointments: ["id", "patientId", "patientName", "doctorId", "doctorName", "serviceId", "serviceName", "date", "time", "status", "queueNumber", "notes", "createdAt"],
  medicalRecords: ["id", "patientId", "appointmentId", "doctorId", "doctorName", "date", "diagnosis", "symptoms", "treatment", "clinicalDecision", "referralDestination", "observationNotes", "status", "lockedAt", "lockedBy", "notes", "createdAt", "updatedAt"],
  medicines: ["id", "code", "name", "genericName", "brandName", "category", "form", "strength", "unit", "group", "stock", "minStock", "maxStock", "price", "buyPrice", "sellPrice", "manufacturer", "supplier", "batchNumber", "expiryDate", "location", "barcode", "description", "status", "isActive", "requiresPrescription", "lastStockOpname", "stockOpnameNotes", "createdAt", "updatedAt"],
  medicalEquipments: ["id", "code", "name", "category", "brand", "model", "quantity", "condition", "location", "purchaseDate", "lastMaintenanceDate", "nextMaintenanceDate", "notes", "status", "createdAt", "updatedAt"],
  labOrders: ["id", "patientId", "patientName", "medicalRecordId", "doctorId", "doctorName", "priority", "status", "notes", "requestedAt", "updatedAt"],
  labResults: ["id", "patientId", "labOrderId", "testName", "resultValue", "unit", "notes", "performedAt", "createdAt"],
  payments: ["id", "medicalRecordId", "patientId", "amount", "method", "notes", "createdAt", "paidAt"],
  billingRecords: ["id", "medicalRecordId", "patientId", "patientName", "serviceCost", "medicineCost", "labCost", "inpatientCost", "equipmentCost", "adminCost", "discount", "insuranceCoverage", "total", "paidAmount", "status", "notes", "createdAt", "updatedAt"],
  passwordResetRequests: ["id", "userId", "email", "token", "expiresAt", "used", "createdAt"],
  pharmacyRequests: ["id", "patientId", "patientName", "medicalRecordId", "requestedBy", "doctorId", "doctorName", "status", "verificationNotes", "dispensingNotes", "requestedAt", "fulfilledAt", "notes", "updatedAt"],
  insuranceProfiles: ["id", "patientId", "patientName", "provider", "policyNumber", "planName", "validUntil", "rateMultiplier", "coverageNotes", "lastVerifiedAt", "createdAt", "updatedAt"],
  insuranceBridgeMembers: ["id", "participantNumber", "name", "facility", "status", "coverageLevel", "lastClaimDate"],
  beds: ["id", "bedNumber", "ward", "status", "lastCleanedAt", "assignedPatientId"],
  inpatientAdmissions: ["id", "patientId", "patientName", "bedId", "bedNumber", "ward", "admittedAt", "expectedDischarge", "status", "attendingDoctorId", "attendingDoctorName", "notes", "dischargedAt", "dischargeDisposition", "medicalRecordId", "updatedAt"],
  doctorVisitNotes: ["id", "admissionId", "doctorId", "doctorName", "date", "note", "updatedAt"],
  patientNotifications: ["id", "patientId", "patientName", "channel", "message", "targetAt", "status", "createdAt", "updatedAt"],
  satisfactionSurveys: ["id", "patientId", "patientName", "rating", "comments", "submittedAt"],
  documents: ["id", "title", "category", "description", "filename", "originalName", "mimeType", "size", "uploadedAt", "uploader", "createdAt", "updatedAt"],
  clinicSettings: ["id", "name", "address", "phone", "email", "operationalHours", "description", "createdAt", "updatedAt"],
  auditLogs: ["id", "collection", "itemId", "action", "userId", "username", "role", "beforeSnapshot", "afterSnapshot", "reason", "createdAt"],
}

const detailTables: Partial<Record<CollectionName, string[]>> = {
  doctors: ["doctor_schedules"],
  appointments: ["appointment_services", "appointment_triage"],
  medicalRecords: ["prescriptions", "medical_record_equipments", "vital_signs"],
  labOrders: ["lab_order_tests"],
  pharmacyRequests: ["pharmacy_request_items"],
}

function toMysqlDatetime(value?: unknown) {
  if (!value) return value
  if (value instanceof Date) return value.toISOString().slice(0, 19).replace("T", " ")
  if (typeof value === "string") return value.slice(0, 19).replace("T", " ")
  return value
}

function normalizeValue(value: unknown) {
  if (value instanceof Date) return value.toISOString()
  if (typeof value === "bigint") return Number(value)
  return value
}

function normalizeRow(row: Row) {
  const normalized: Row = {}
  for (const [key, value] of Object.entries(row)) {
    normalized[key] = normalizeValue(value)
  }
  return normalized
}

function pickColumns(collection: CollectionName, item: Row) {
  const picked: Row = {}
  for (const column of tableColumns[collection]) {
    if (column === "beforeSnapshot") {
      picked[column] = item.before === undefined ? null : JSON.stringify(item.before)
      continue
    }
    if (column === "afterSnapshot") {
      picked[column] = item.after === undefined ? null : JSON.stringify(item.after)
      continue
    }
    if (item[column] === undefined) continue
    const value = item[column]
    picked[column] = column.endsWith("At") || column.endsWith("Date") || column === "date" || column === "paidAt" || column === "performedAt" || column === "validUntil"
      ? toMysqlDatetime(value)
      : value
  }
  return picked
}

async function insertRow(collection: CollectionName, item: Row) {
  const table = tableMap[collection]
  const data = pickColumns(collection, item)
  await db.query(`INSERT INTO \`${table}\` SET ?`, [data])
}

async function insertDetails(collection: CollectionName, item: Row) {
  if (collection === "doctors") {
    for (const schedule of item.schedules ?? []) {
      await db.query("INSERT INTO doctor_schedules (id, doctorId, day, startTime, endTime) VALUES (UUID(), ?, ?, ?, ?)", [
        item.id,
        schedule.day,
        schedule.startTime,
        schedule.endTime,
      ])
    }
  }

  if (collection === "appointments") {
    const serviceIds = item.serviceIds?.length ? item.serviceIds : item.serviceId ? [item.serviceId] : []
    for (const serviceId of serviceIds) {
      await db.query("INSERT IGNORE INTO appointment_services (appointmentId, serviceId) VALUES (?, ?)", [item.id, serviceId])
    }
    if (item.triage) {
      await db.query(
        `INSERT INTO appointment_triage (
          appointmentId, bloodPressure, heartRate, temperature, weight, height,
          respiratoryRate, complaints, notes, nurseName, recordedAt
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          item.id,
          item.triage.vitalSigns?.bloodPressure ?? null,
          item.triage.vitalSigns?.heartRate ?? null,
          item.triage.vitalSigns?.temperature ?? null,
          item.triage.vitalSigns?.weight ?? null,
          item.triage.vitalSigns?.height ?? null,
          item.triage.vitalSigns?.respiratoryRate ?? null,
          item.triage.complaints ?? null,
          item.triage.notes ?? null,
          item.triage.nurseName ?? null,
          toMysqlDatetime(item.triage.recordedAt),
        ],
      )
    }
  }

  if (collection === "medicalRecords") {
    for (const prescription of item.prescription ?? []) {
      await db.query(
        "INSERT INTO prescriptions (id, medicalRecordId, medicineId, medicineName, dosage, frequency, duration, quantity, notes) VALUES (UUID(), ?, ?, ?, ?, ?, ?, ?, ?)",
        [item.id, prescription.medicineId, prescription.medicineName, prescription.dosage, prescription.frequency, prescription.duration, prescription.quantity, prescription.notes ?? null],
      )
    }
    for (const equipment of item.equipmentsUsed ?? []) {
      await db.query(
        "INSERT INTO medical_record_equipments (id, medicalRecordId, equipmentId, equipmentName, usageNotes) VALUES (UUID(), ?, ?, ?, ?)",
        [item.id, equipment.equipmentId, equipment.equipmentName, equipment.usageNotes ?? null],
      )
    }
    if (item.vitalSigns) {
      await db.query(
        "INSERT INTO vital_signs (medicalRecordId, bloodPressure, heartRate, temperature, weight, height, respiratoryRate) VALUES (?, ?, ?, ?, ?, ?, ?)",
        [item.id, item.vitalSigns.bloodPressure ?? null, item.vitalSigns.heartRate ?? null, item.vitalSigns.temperature ?? null, item.vitalSigns.weight ?? null, item.vitalSigns.height ?? null, item.vitalSigns.respiratoryRate ?? null],
      )
    }
  }

  if (collection === "labOrders") {
    for (const testName of item.tests ?? []) {
      await db.query("INSERT INTO lab_order_tests (id, labOrderId, testName) VALUES (UUID(), ?, ?)", [item.id, testName])
    }
  }

  if (collection === "pharmacyRequests") {
    for (const prescription of item.items ?? item.prescription ?? []) {
      await db.query(
        "INSERT INTO pharmacy_request_items (id, pharmacyRequestId, medicineId, medicineName, dosage, frequency, duration, quantity, notes) VALUES (UUID(), ?, ?, ?, ?, ?, ?, ?, ?)",
        [item.id, prescription.medicineId, prescription.medicineName, prescription.dosage, prescription.frequency, prescription.duration, prescription.quantity, prescription.notes ?? null],
      )
    }
  }
}

async function deleteDetails(collection: CollectionName, id?: string) {
  const detailNames = detailTables[collection] ?? []
  for (const table of detailNames) {
    const fk =
      table === "doctor_schedules" ? "doctorId" :
      table === "appointment_services" ? "appointmentId" :
      table === "appointment_triage" ? "appointmentId" :
      table === "lab_order_tests" ? "labOrderId" :
      table === "pharmacy_request_items" ? "pharmacyRequestId" :
      "medicalRecordId"
    await db.query(id ? `DELETE FROM \`${table}\` WHERE \`${fk}\` = ?` : `DELETE FROM \`${table}\``, id ? [id] : [])
  }
}

async function hydrateDetails(collection: CollectionName, rows: Row[]) {
  if (rows.length === 0) return rows
  const ids = rows.map((row) => row.id)

  if (collection === "doctors") {
    const [details] = await db.query("SELECT doctorId, day, startTime, endTime FROM doctor_schedules")
    return rows.map((row) => ({ ...row, schedules: (details as Row[]).filter((item) => item.doctorId === row.id).map(({ doctorId, ...schedule }) => schedule) }))
  }

  if (collection === "appointments") {
    const [details] = await db.query("SELECT appointmentId, serviceId FROM appointment_services")
    const [triages] = await db.query("SELECT * FROM appointment_triage")
    return rows.map((row) => {
      const serviceIds = (details as Row[]).filter((item) => item.appointmentId === row.id).map((item) => item.serviceId)
      const triage = (triages as Row[]).find((item) => item.appointmentId === row.id)
      return {
        ...row,
        serviceIds: serviceIds.length ? serviceIds : row.serviceId ? [row.serviceId] : [],
        serviceNames: row.serviceName ? [row.serviceName] : [],
        triage: triage
          ? {
              vitalSigns: {
                bloodPressure: triage.bloodPressure ?? undefined,
                heartRate: triage.heartRate ?? undefined,
                temperature: triage.temperature ?? undefined,
                weight: triage.weight ?? undefined,
                height: triage.height ?? undefined,
                respiratoryRate: triage.respiratoryRate ?? undefined,
              },
              complaints: triage.complaints ?? undefined,
              notes: triage.notes ?? undefined,
              nurseName: triage.nurseName ?? undefined,
              recordedAt: normalizeValue(triage.recordedAt),
            }
          : undefined,
      }
    })
  }

  if (collection === "medicalRecords") {
    const [prescriptions] = await db.query("SELECT medicalRecordId, medicineId, medicineName, dosage, frequency, duration, quantity, notes FROM prescriptions")
    const [equipments] = await db.query("SELECT medicalRecordId, equipmentId, equipmentName, usageNotes FROM medical_record_equipments")
    const [vitals] = await db.query("SELECT * FROM vital_signs")
    return rows.map((row) => ({
      ...row,
      prescription: (prescriptions as Row[]).filter((item) => item.medicalRecordId === row.id).map(({ medicalRecordId, ...item }) => normalizeRow(item)),
      equipmentsUsed: (equipments as Row[]).filter((item) => item.medicalRecordId === row.id).map(({ medicalRecordId, ...item }) => normalizeRow(item)),
      vitalSigns: normalizeRow((vitals as Row[]).find((item) => item.medicalRecordId === row.id) ?? {}),
    }))
  }

  if (collection === "labOrders") {
    const [tests] = await db.query("SELECT labOrderId, testName FROM lab_order_tests")
    return rows.map((row) => ({ ...row, tests: (tests as Row[]).filter((item) => item.labOrderId === row.id).map((item) => item.testName) }))
  }

  if (collection === "pharmacyRequests") {
    const [items] = await db.query("SELECT pharmacyRequestId, medicineId, medicineName, dosage, frequency, duration, quantity, notes FROM pharmacy_request_items")
    return rows.map((row) => {
      const prescriptions = (items as Row[]).filter((item) => item.pharmacyRequestId === row.id).map(({ pharmacyRequestId, ...item }) => normalizeRow(item))
      return { ...row, items: prescriptions, prescription: prescriptions }
    })
  }

  if (collection === "auditLogs") {
    return rows.map((row) => {
      const normalized = { ...row }
      if (normalized.beforeSnapshot) normalized.before = JSON.parse(normalized.beforeSnapshot)
      if (normalized.afterSnapshot) normalized.after = JSON.parse(normalized.afterSnapshot)
      delete normalized.beforeSnapshot
      delete normalized.afterSnapshot
      return normalized
    })
  }

  return rows
}

export async function initDataStore() {
  for (const user of REQUIRED_DEFAULT_USERS) {
    await db.query(
      `INSERT INTO users (id, username, name, email, role, password, createdAt)
       VALUES (?, ?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         name = VALUES(name),
         email = VALUES(email),
         role = VALUES(role),
         password = VALUES(password)`,
      [user.id, user.username, user.name, user.email, user.role, user.password, toMysqlDatetime(user.createdAt)],
    )
  }

  for (const collection of Object.keys(defaultData) as CollectionName[]) {
    if (collection === "users") continue
    const [rows] = await db.query(`SELECT COUNT(*) as total FROM \`${tableMap[collection]}\``)
    if (((rows as Row[])[0]?.total ?? 0) === 0 && defaultData[collection].length > 0) {
      await writeCollection(collection, defaultData[collection])
    }
  }
}

export async function readCollection<K extends CollectionName>(collection: K): Promise<DefaultData[K]> {
  const [rows] = await db.query(`SELECT * FROM \`${tableMap[collection]}\``)
  const normalized = (rows as Row[]).map(normalizeRow)
  const hydrated = await hydrateDetails(collection, normalized)
  return hydrated as DefaultData[K]
}

export async function writeCollection<K extends CollectionName>(collection: K, data: DefaultData[K]): Promise<void> {
  const table = tableMap[collection]
  await db.query("SET FOREIGN_KEY_CHECKS = 0")
  try {
    await deleteDetails(collection)
    await db.query(`DELETE FROM \`${table}\``)
    for (const item of data as Row[]) {
      await insertRow(collection, item)
      await insertDetails(collection, item)
    }
  } finally {
    await db.query("SET FOREIGN_KEY_CHECKS = 1")
  }
}
