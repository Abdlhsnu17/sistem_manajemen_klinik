import { Router } from "express"
import { CollectionController } from "../controllers/collectionController"
import type { CollectionName } from "../models/defaultData"
import { requireNonEmptyBody, validate } from "../middlewares/validate"
import { collectionCreateSchemas, collectionUpdateSchemas } from "../validators/collectionSchemas"
import { collectionPermissions } from "../config/collectionPermissions"
import { requireRole, requireOwnershipOrRole } from "../middlewares/auth"

type GenericCollectionName = Exclude<CollectionName, "documents">

const pathMap: Record<GenericCollectionName, string> = {
  users: "users",
  patients: "patients",
  doctors: "doctors",
  services: "services",
  appointments: "appointments",
  medicalRecords: "medical-records",
  medicines: "medicines",
  medicalEquipments: "medical-equipments",
  labOrders: "lab-orders",
  labResults: "lab-results",
  payments: "payments",
  billingRecords: "billing-records",
  passwordResetRequests: "password-resets",
  pharmacyRequests: "pharmacy-requests",
  insuranceProfiles: "insurance-profiles",
  insuranceBridgeMembers: "insurance-bridge-members",
  beds: "beds",
  inpatientAdmissions: "inpatient-admissions",
  doctorVisitNotes: "doctor-visit-notes",
  patientNotifications: "patient-notifications",
  satisfactionSurveys: "satisfaction-surveys",
  clinicSettings: "clinic-settings",
  auditLogs: "audit-logs",
  radiologyOrders: "radiology-orders",
  clinicalDocuments: "clinical-documents",
}

function createCollectionRouter<K extends CollectionName>(collection: K) {
  const router = Router()
  const createValidation = collectionCreateSchemas[collection]
    ? validate(collectionCreateSchemas[collection]!)
    : requireNonEmptyBody
  const updateValidation = collectionUpdateSchemas[collection]
    ? validate(collectionUpdateSchemas[collection]!)
    : requireNonEmptyBody
  const { read, write } = collectionPermissions[collection]
  const requireRead = requireRole(...read)
  const requireWrite = requireRole(...write)

  router.get("/", requireRead, (req, res) => CollectionController.list(req, res, collection))
  router.get("/:id", requireRead, (req, res) => CollectionController.getOne(req, res, collection))
  router.post("/", requireWrite, createValidation, (req, res, next) => CollectionController.create(req, res, collection, next))

  if (collection === "users") {
    const requireUserUpdate = requireOwnershipOrRole(...write)
    router.put("/:id", requireUserUpdate, updateValidation, (req, res, next) =>
      CollectionController.update(req, res, collection, next),
    )
  } else {
    router.put("/:id", requireWrite, updateValidation, (req, res, next) =>
      CollectionController.update(req, res, collection, next),
    )
  }

  router.delete("/:id", requireWrite, (req, res) => CollectionController.remove(req, res, collection))

  return router
}

export function registerCollectionRoutes(router: Router) {
  for (const [collection, path] of Object.entries(pathMap) as [GenericCollectionName, string][]) {
    router.use(`/${path}`, createCollectionRouter(collection))
  }
}

export const collectionPaths = pathMap
