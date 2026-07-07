import { body, type ValidationChain } from "express-validator"
import type { CollectionName } from "../models/defaultData"
import { USER_ROLES } from "../types"

export const collectionCreateSchemas: Partial<Record<CollectionName, ValidationChain[]>> = {
  users: [
    body("username").isString().trim().notEmpty(),
    body("password").isString().isLength({ min: 6 }),
    body("name").isString().trim().notEmpty(),
    body("email").isEmail(),
    body("role").isIn(USER_ROLES),
  ],
  patients: [
    body("noRM").isString().trim().notEmpty(),
    body("nik").isString().trim().notEmpty(),
    body("name").isString().trim().notEmpty(),
    body("birthDate").isString().notEmpty(),
    body("gender").isIn(["Laki-laki", "Perempuan"]),
    body("address").isString().trim().notEmpty(),
    body("phone").isString().trim().notEmpty(),
  ],
  doctors: [
    body("name").isString().trim().notEmpty(),
    body("specialization").isString().trim().notEmpty(),
    body("phone").isString().trim().notEmpty(),
    body("email").isEmail(),
  ],
  appointments: [
    body("patientId").isString().trim().notEmpty(),
    body("doctorId").isString().trim().notEmpty(),
    body("date").isString().notEmpty(),
    body("time").isString().notEmpty(),
  ],
  medicalRecords: [
    body("patientId").isString().trim().notEmpty(),
    body("appointmentId").isString().trim().notEmpty(),
    body("doctorId").isString().trim().notEmpty(),
    body("diagnosis").isString().trim().notEmpty(),
  ],
  labOrders: [
    body("patientId").isString().trim().notEmpty(),
    body("medicalRecordId").isString().trim().notEmpty(),
    body("tests").isArray({ min: 1 }),
  ],
  medicines: [
    body("code").isString().trim().notEmpty(),
    body("name").isString().trim().notEmpty(),
    body("stock").isNumeric(),
    body("price").isNumeric(),
  ],
  payments: [
    body("medicalRecordId").isString().trim().notEmpty(),
    body("patientId").isString().trim().notEmpty(),
    body("amount").isFloat({ gt: 0 }),
    body("method").isIn(["tunai", "transfer-himbara", "qris", "asuransi-swasta", "asuransi-bumn", "asuransi-syariah", "bpjs"]),
  ],
  billingRecords: [
    body("medicalRecordId").isString().trim().notEmpty(),
    body("patientId").isString().trim().notEmpty(),
    body("total").isNumeric(),
  ],
  beds: [
    body("bedNumber").isString().trim().notEmpty(),
    body("ward").isString().trim().notEmpty(),
  ],
  inpatientAdmissions: [
    body("patientId").isString().trim().notEmpty(),
    body("bedId").isString().trim().notEmpty(),
  ],
}

export const collectionUpdateSchemas: Partial<Record<CollectionName, ValidationChain[]>> = {
  users: [
    body().custom((value) => {
      if (typeof value !== "object" || value === null || Array.isArray(value) || Object.keys(value).length === 0) {
        throw new Error("Body request tidak boleh kosong")
      }
      return true
    }),
    body("username").optional().isString().trim().notEmpty(),
    body("password").optional().isString().isLength({ min: 6 }),
    body("name").optional().isString().trim().notEmpty(),
    body("email").optional().isEmail(),
    body("role").optional().isIn(USER_ROLES),
  ],
}
