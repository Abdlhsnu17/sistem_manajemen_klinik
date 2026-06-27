import { useState, useEffect } from "react"

/**
 * Custom Hook untuk load data dari API dengan error handling
 * Menggantikan pola sync get* functions dengan async loading
 * 
 * Usage:
 * const { data, loading, error } = useClinicData("patients")
 * 
 * Supported collections:
 * - "patients"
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
  Patient,
  Doctor,
  Service,
  Appointment,
  MedicalRecord,
  Medicine,
  MedicalEquipment,
  PaymentRecord,
  PaymentSummary,
  LabResult,
  DocumentCategory,
  DocumentUpload,
  PharmacyRequest,
  InsuranceProfile,
  InsuranceBridgeMember,
  Bed,
  InpatientAdmission,
  DoctorVisitNote,
  PatientNotification,
  SatisfactionSurvey,
} from "@/lib/auth-types"
import {
  getPatients,
  getDoctors,
  getServices,
  getAppointments,
  getTodayAppointments,
  getMedicalRecords,
  getMedicines,
  getMedicalEquipments,
  getLabResults,
  getDocuments,
  getPayments,
  getPaymentSummaries,
  getPharmacyRequests,
  getInsuranceProfiles,
  getInsuranceBridgeMembers,
  getBeds,
  getAdmissions,
  getVisitNotes,
  getPatientNotifications,
  getSatisfactionSurveys,
} from "@/lib/clinic-utils"

type CollectionType = 
  | "patients"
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
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchData()
  }, [collection, refreshKey])

  const refetch = async () => {
    await fetchData()
  }

  return { data, loading, error, refetch }
}

/**
 * Loading component untuk menampilkan state loading
 */
export function DataLoading({ message = "Memuat data..." }: { message?: string }) {
  return (
    <div className="flex items-center justify-center p-8">
      <div className="text-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4" />
        <p className="text-muted-foreground">{message}</p>
      </div>
    </div>
  )
}

/**
 * Error component untuk menampilkan error
 */
export function DataError({ error, onRetry }: { error: Error; onRetry: () => void }) {
  return (
    <div className="p-8 bg-red-50 border border-red-200 rounded-lg text-center">
      <p className="text-red-800 mb-4">
        Server tidak dapat menghubungi database. Pastikan MySQL running.
      </p>
      <p className="text-sm text-red-600 mb-4 font-mono">
        {error.message}
      </p>
      <button
        onClick={onRetry}
        className="bg-red-600 text-white px-4 py-2 rounded hover:bg-red-700"
      >
        Coba Lagi
      </button>
    </div>
  )
}
