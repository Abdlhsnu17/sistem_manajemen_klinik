import { useState } from "react";

/**
 * Custom Hook untuk load data dari API dengan error handling
 * Menggantikan pola sync get* functions dengan async loading
 * 
 * Usage:
 * const { data, loading, error } = useClinicData("patients")
 * 
 * Supported collections:
 * - "patients"
 * - "users"
 * - "doctors"
 * - "services"
 * - "appointments"
 * - "appointments/today"
 * - "medical-records"
 * - "medicines"
 * - "medical-equipments"
 * - "lab-results"
 * - "payments"
 */

import type {
    Appointment,
    Bed,
    Doctor,
    DoctorVisitNote,
    DocumentCategory,
    DocumentUpload,
    InpatientAdmission,
    InsuranceBridgeMember,
    InsuranceProfile,
    LabResult,
    MedicalEquipment,
    MedicalRecord,
    Medicine,
    Patient,
    PatientNotification,
    PaymentRecord,
    PaymentSummary,
    PharmacyRequest,
    SatisfactionSurvey,
    Service,
    User,
} from "@/lib/auth-types";
import { fetchUsers } from "@/lib/auth-utils";
import {
    getAdmissions,
    getAppointments,
    getBeds,
    getDoctors,
    getDocuments,
    getInsuranceBridgeMembers,
    getInsuranceProfiles,
    getLabResults,
    getMedicalEquipments,
    getMedicalRecords,
    getMedicines,
    getPatientNotifications,
    getPatients,
    getPayments,
    getPaymentSummaries,
    getPharmacyRequests,
    getSatisfactionSurveys,
    getServices,
    getTodayAppointments,
    getVisitNotes,
} from "@/lib/clinic-utils";

type CollectionType = 
  | "patients"
  | "users"
  | "doctors"
  | "services"
  | "appointments"
  | "appointments/today"
  | "medical-records"
  | "medicines"
  | "medical-equipments"
  | "lab-results"
  | "payments"
  | "payment-summaries"
  | "documents"
  | `documents?category=${DocumentCategory}`
  | "pharmacy-requests"
  | "insurance-profiles"
  | "insurance-bridge-members"
  | "beds"
  | "inpatient-admissions"
  | "doctor-visit-notes"
  | "patient-notifications"
  | "satisfaction-surveys"

type DataType =
  | Patient
  | User
  | Doctor
  | Service
  | Appointment
  | MedicalRecord
  | Medicine
  | MedicalEquipment
  | LabResult
  | PaymentRecord
  | PaymentSummary
  | DocumentUpload
  | PharmacyRequest
  | InsuranceProfile
  | InsuranceBridgeMember
  | Bed
  | InpatientAdmission
  | DoctorVisitNote
  | PatientNotification
  | SatisfactionSurvey

interface UseClinicDataResult<T> {
  data: T[]
  loading: boolean
  error: Error | null
  refetch: () => Promise<void>
}

export function useClinicData<T extends DataType>(
  collection: CollectionType,
  refreshKey?: unknown
): UseClinicDataResult<T> {
  const [data, setData] = useState<T[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<Error | null>(null)

  const getFetcher = (): (() => Promise<T[]>) => {
    if (collection.startsWith("documents?category=")) {
      const category = collection.split("=").at(1) as DocumentCategory | undefined
      return (() => getDocuments(category) as Promise<T[]>)
    }
    if (collection === "documents") {
      const category =
        typeof refreshKey === "string" && refreshKey !== "semua-kategori"
          ? (refreshKey as DocumentCategory)
          : undefined
      return (() => getDocuments(category) as Promise<T[]>)
    }

    const fetchers: Record<Exclude<CollectionType, `documents?category=${DocumentCategory}`>, () => Promise<T[]>> = {
      patients: getPatients as () => Promise<T[]>,
      users: fetchUsers as any,
      doctors: getDoctors as () => Promise<T[]>,
      services: getServices as () => Promise<T[]>,
      appointments: getAppointments as () => Promise<T[]>,
      "appointments/today": getTodayAppointments as () => Promise<T[]>,
      "medical-records": getMedicalRecords as () => Promise<T[]>,
      medicines: getMedicines as () => Promise<T[]>,
      "medical-equipments": getMedicalEquipments as () => Promise<T[]>,
      "lab-results": getLabResults as () => Promise<T[]>,
      payments: getPayments as () => Promise<T[]>,
      "payment-summaries": getPaymentSummaries as () => Promise<T[]>,
      documents: getDocuments as () => Promise<T[]>,
      "pharmacy-requests": getPharmacyRequests as () => Promise<T[]>,
      "insurance-profiles": getInsuranceProfiles as () => Promise<T[]>,
      "insurance-bridge-members": getInsuranceBridgeMembers as () => Promise<T[]>,
      beds: getBeds as () => Promise<T[]>,
      "inpatient-admissions": getAdmissions as () => Promise<T[]>,
      "doctor-visit-notes": getVisitNotes as () => Promise<T[]>,
      "patient-notifications": getPatientNotifications as () => Promise<T[]>,
      "satisfaction-surveys": getSatisfactionSurveys as () => Promise<T[]>,
    }

    const fetcher = fetchers[collection as Exclude<CollectionType, `documents?category=${DocumentCategory}`>]
    if (!fetcher) {
      throw new Error(`Unknown collection: ${collection}`)
    }
    return fetcher
  }

  const fetchData = async () => {
    try {
      setLoading(true)
      setError(null)
      const result = await getFetcher()()
      setData(result)
    } catch (err) {
      setError(err instanceof Error ? err : new Error(String(err)))
    } finally {
