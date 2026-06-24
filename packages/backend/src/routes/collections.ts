import { Router } from "express"
import { CollectionController } from "../controllers/collectionController"
import type { CollectionName } from "../models/defaultData"
import { requireNonEmptyBody, validate } from "../middlewares/validate"
import { collectionCreateSchemas } from "../validators/collectionSchemas"

const pathMap: Record<CollectionName, string> = {
  users: "users",
  documents: "documents",
  patients: "patients",
  doctors: "doctors",
  services: "services",
  appointments: "appointments",
  medicalRecords: "medical-records",
  medicines: "medicines",
  medicalEquipments: "medical-equipments",
  labResults: "lab-results",
  payments: "payments",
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
}

function createCollectionRouter<K extends CollectionName>(collection: K) {
  const router = Router()
  const createValidation = collectionCreateSchemas[collection]
    ? validate(collectionCreateSchemas[collection]!)
    : requireNonEmptyBody
  const updateValidation = requireNonEmptyBody

  router.get("/", (req, res) => CollectionController.list(req, res, collection))
  router.get("/:id", (req, res) => CollectionController.getOne(req, res, collection))
  router.post("/", createValidation, (req, res) => CollectionController.create(req, res, collection))
  router.put("/:id", updateValidation, (req, res) => CollectionController.update(req, res, collection))
  router.delete("/:id", (req, res) => CollectionController.remove(req, res, collection))

  return router
}

export function registerCollectionRoutes(router: Router) {
  for (const [collection, path] of Object.entries(pathMap) as [CollectionName, string][]) {
    router.use(`/${path}`, createCollectionRouter(collection))
  }
}

export const collectionPaths = pathMap
