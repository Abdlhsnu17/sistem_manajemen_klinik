"use client"

import { useCallback, useEffect, useMemo, useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import type {
  Appointment,
  Bed,
  DoctorVisitNote,
  InpatientAdmission,
  MedicalRecord,
  Patient,
} from "@/lib/auth-types"
import {
  createAdmission,
  createVisitNote,
  deleteAdmission,
  deleteVisitNote,
  dischargeAdmission,
  updateAdmission,
  updateBed,
  updateVisitNote,
} from "@/lib/clinic-utils"
import { DataError, DataLoading, useClinicData } from "@/hooks/use-clinic-data"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"

type PatientSelectionOption = {
  patientId: string
  patientName: string
  recordId?: string
  admissionDate?: string
  diagnosis?: string
  attendingDoctorName?: string
  attendingDoctorId?: string
  patientNoRM?: string
  patientAgeLabel?: string | null
}

const statusLabels: Record<InpatientAdmission["status"], string> = {
  ongoing: "Ranap (sedang dirawat)",
  discharged: "Pulang dalam keadaan sehat",
  pending: "Menunggu keputusan dokter",
}

const statusOptions: { value: InpatientAdmission["status"]; label: string }[] = [
  { value: "ongoing", label: "Ranap (memerlukan rawat inap)" },
  { value: "discharged", label: "Pulang normal setelah berobat" },
  { value: "pending", label: "Menunggu keputusan dokter" },
]

type AdmissionFormState = Partial<InpatientAdmission> & { patientNoRM?: string }

const initialAdmissionForm: AdmissionFormState = {
  patientId: "",
  patientName: "",
  bedId: "",
  ward: "",
  attendingDoctorName: "",
  attendingDoctorId: "",
  notes: "",
  status: "ongoing",
  patientNoRM: "",
}

const initialVisitForm: Partial<DoctorVisitNote> = {
  admissionId: "",
  doctorName: "",
  note: "",
}

const formatAdmissionDate = (date?: string) => date?.split("T")[0]

const calculateAgeYears = (birthDate?: string) => {
  if (!birthDate) return null
  const parsed = new Date(birthDate)
  if (Number.isNaN(parsed.getTime())) return null
  const ageMs = Date.now() - parsed.getTime()
  if (ageMs < 0) return null
  return Math.floor(ageMs / (365.25 * 24 * 60 * 60 * 1000))
}

const formatPatientAge = (birthDate?: string) => {
  const age = calculateAgeYears(birthDate)
  return age === null ? null : `${age} tahun`
}

export default function RawatInapPage() {
  const { data: beds = [], loading: bedsLoading, error: bedsError, refetch: refetchBeds } = useClinicData<Bed>("beds")
  const { data: admissions = [], loading: admissionsLoading, error: admissionsError, refetch: refetchAdmissions } = useClinicData<InpatientAdmission>("inpatient-admissions")
  const { data: notes = [], loading: notesLoading, error: notesError, refetch: refetchNotes } = useClinicData<DoctorVisitNote>("doctor-visit-notes")
  const { data: medicalRecords = [], loading: medicalRecordsLoading, error: medicalRecordsError, refetch: refetchMedicalRecords } = useClinicData<MedicalRecord>("medical-records")
  const { data: patients = [], loading: patientsLoading, error: patientsError, refetch: refetchPatients } = useClinicData<Patient>("patients")
  const { data: appointments = [], loading: appointmentsLoading, error: appointmentsError, refetch: refetchAppointments } = useClinicData<Appointment>("appointments")

  const [dischargingAdmissionId, setDischargingAdmissionId] = useState<string | null>(null)
  const [admissionForm, setAdmissionForm] = useState<AdmissionFormState>(initialAdmissionForm)
  const [visitForm, setVisitForm] = useState<Partial<DoctorVisitNote>>(initialVisitForm)
  const [editingAdmissionId, setEditingAdmissionId] = useState<string | null>(null)
  const [editingVisitNoteId, setEditingVisitNoteId] = useState<string | null>(null)

  const patientMap = useMemo(() => new Map(patients.map((patient) => [patient.id, patient])), [patients])
  const admissionMap = useMemo(
    () => new Map(admissions.map((admission) => [admission.id, admission])),
    [admissions]
  )

  const refresh = async () => {
    await Promise.all([
      refetchBeds(),
      refetchAdmissions(),
      refetchNotes(),
      refetchMedicalRecords(),
      refetchPatients(),
      refetchAppointments(),
    ])
  }


  const latestMedicalRecordByPatient = useMemo(() => {
    const map = new Map<string, MedicalRecord>()
    medicalRecords.forEach((record) => {
      const existing = map.get(record.patientId)
      if (!existing || record.date > existing.date) {
        map.set(record.patientId, record)
      }
    })
    return map
  }, [medicalRecords])

  const firstAppointmentByPatient = useMemo(() => {
    const map = new Map<string, Appointment>()
    const getTimestamp = (appointment: Appointment) => {
      const base = appointment.createdAt || appointment.date
      return new Date(base).getTime()
    }

    appointments.forEach((appointment) => {
      const existing = map.get(appointment.patientId)
      if (!existing || getTimestamp(appointment) < getTimestamp(existing)) {
        map.set(appointment.patientId, appointment)
      }
    })

    return map
  }, [appointments])

  const latestVisitDoctorByPatient = useMemo(() => {
    const map = new Map<string, DoctorVisitNote>()
    const getTime = (note: DoctorVisitNote) => {
      const timestamp = note.date || note.updatedAt
      return new Date(timestamp).getTime()
    }

    notes.forEach((note) => {
      const admission = admissionMap.get(note.admissionId)
      if (!admission) return
      const existing = map.get(admission.patientId)
      if (!existing || getTime(note) > getTime(existing)) {
        map.set(admission.patientId, note)
      }
    })

    return map
  }, [notes, admissionMap])

  const patientSelection = useMemo<PatientSelectionOption[]>(() => {
    const options: PatientSelectionOption[] = Array.from(latestMedicalRecordByPatient.values()).map((record) => {
      const patient = patientMap.get(record.patientId)
      const visitNote = latestVisitDoctorByPatient.get(record.patientId)
      const appointment = firstAppointmentByPatient.get(record.patientId)
      return {
        patientId: record.patientId,
        patientName: patient?.name ?? "Pasien",
        recordId: record.id,
        admissionDate: record.date,
        diagnosis: record.diagnosis,
        attendingDoctorName:
          visitNote?.doctorName ?? record.doctorName ?? appointment?.doctorName,
        attendingDoctorId:
          visitNote?.doctorId ?? record.doctorId ?? appointment?.doctorId,
        patientNoRM: patient?.noRM,
        patientAgeLabel: formatPatientAge(patient?.birthDate),
      }
    })

    patientMap.forEach((patient) => {
      if (!latestMedicalRecordByPatient.has(patient.id)) {
        const visitNote = latestVisitDoctorByPatient.get(patient.id)
        const appointment = firstAppointmentByPatient.get(patient.id)
        options.push({
          patientId: patient.id,
          patientName: patient.name,
          attendingDoctorName: visitNote?.doctorName ?? appointment?.doctorName,
          attendingDoctorId: visitNote?.doctorId ?? appointment?.doctorId,
          patientNoRM: patient.noRM,
          patientAgeLabel: formatPatientAge(patient.birthDate),
        })
      }
    })

    return options
  }, [latestMedicalRecordByPatient, latestVisitDoctorByPatient, patientMap, firstAppointmentByPatient])

  const filteredPatientSelection = patientSelection

  const applyPatientSelection = (option?: PatientSelectionOption) => {
    if (!option) return
    setAdmissionForm((prev) => ({
      ...prev,
      patientId: option.patientId,
      patientName: option.patientName,
      medicalRecordId: option.recordId ?? prev.medicalRecordId,
      patientNoRM: option.patientNoRM ?? prev.patientNoRM,
      attendingDoctorName: option.attendingDoctorName ?? prev.attendingDoctorName,
      attendingDoctorId: option.attendingDoctorId ?? prev.attendingDoctorId,
    }))
  }

  const handlePatientSelect = (patientId: string) => {
    const selection = patientSelection.find((option) => option.patientId === patientId)
    applyPatientSelection(selection)
  }

  const resetAdmissionForm = () => {
    setAdmissionForm(initialAdmissionForm)
    setEditingAdmissionId(null)
  }

  const resetVisitForm = () => {
    setVisitForm(initialVisitForm)
    setEditingVisitNoteId(null)
  }

  const handleAssignBed = async () => {
    const status = admissionForm.status ?? "ongoing"
    const requiresBed = status === "ongoing"
    const bed = requiresBed ? beds.find((item) => item.id === admissionForm.bedId) : undefined

    if (requiresBed && !bed) return

    if (!editingAdmissionId && requiresBed && bed) {
      await updateBed(bed.id, {
        status: "occupied",
        assignedPatientId: admissionForm.patientId,
      })
    }

    const { patientNoRM: _, ...restForm } = admissionForm
    const payload: Partial<InpatientAdmission> = {
      ...restForm,
      bedId: bed?.id ?? "",
      bedNumber: bed?.bedNumber ?? "",
      ward: bed?.ward ?? admissionForm.ward ?? "",
      status,
      admittedAt: admissionForm.admittedAt ?? new Date().toISOString(),
    }

    if (editingAdmissionId) {
      await updateAdmission(editingAdmissionId, payload)
    } else {
      await createAdmission(payload)
    }
    resetAdmissionForm()
    await refresh()
  }

  const handleEditAdmission = (admission: InpatientAdmission) => {
    setEditingAdmissionId(admission.id)
    setAdmissionForm({
      patientId: admission.patientId,
      patientName: admission.patientName,
      bedId: admission.bedId ?? "",
      ward: admission.ward ?? "",
      attendingDoctorName: admission.attendingDoctorName ?? "",
      attendingDoctorId: admission.attendingDoctorId ?? "",
      notes: admission.notes ?? "",
      status: admission.status,
      medicalRecordId: admission.medicalRecordId,
      patientNoRM: patients.find((patient) => patient.id === admission.patientId)?.noRM,
    })
  }

  const handleDeleteAdmission = async (admissionId: string) => {
    if (!admissionId) {
      console.warn("ID rawat inap tidak tersedia, batalkan permintaan.")
      return
    }

    if (!window.confirm("Hapus data rawat inap ini?")) return

    try {
      await deleteAdmission(admissionId)
      if (editingAdmissionId === admissionId) {
        resetAdmissionForm()
      }
      await refresh()
    } catch (error) {
      console.error("Gagal menghapus rawat inap", error)
      window.alert(
        error instanceof Error
          ? error.message
          : "Gagal menghapus rawat inap. Periksa koneksi backend dan coba lagi."
      )
    }
  }

  const handleVisitNote = async () => {
    if (!visitForm.admissionId) return
    if (editingVisitNoteId) {
      await updateVisitNote(editingVisitNoteId, visitForm)
    } else {
      await createVisitNote({
        ...visitForm,
        date: new Date().toISOString().split("T")[0],
      })
    }
    resetVisitForm()
    await refresh()
  }

  const handleEditVisitNote = (note: DoctorVisitNote) => {
    setEditingVisitNoteId(note.id)
    setVisitForm({
      admissionId: note.admissionId,
      doctorName: note.doctorName,
      note: note.note,
    })
  }

  const handleDeleteVisitNote = async (noteId: string) => {
    if (!noteId) {
      console.warn("ID catatan visit dokter tidak tersedia.")
      window.alert("Tidak dapat menghapus catatan visit karena ID tidak ditemukan.")
      return
    }

    if (!window.confirm("Hapus catatan visit dokter ini?")) return

    try {
      await deleteVisitNote(noteId)
      if (editingVisitNoteId === noteId) {
        resetVisitForm()
      }
      await refresh()
    } catch (error) {
      console.error("Gagal menghapus catatan visit dokter", error)
      window.alert(
        error instanceof Error
          ? error.message
          : "Gagal menghapus catatan visit dokter. Periksa koneksi backend dan coba lagi."
      )
    }
  }

  const handleDischarge = async (admissionId: string) => {
    setDischargingAdmissionId(admissionId)
    try {
      await dischargeAdmission(admissionId)
      await refresh()
    } catch (error) {
      console.error("Gagal memulangkan pasien rawat inap", error)
    } finally {
      setDischargingAdmissionId(null)
    }
  }

  const isLoading = bedsLoading || admissionsLoading || notesLoading || medicalRecordsLoading || patientsLoading || appointmentsLoading
  const combinedError = bedsError || admissionsError || notesError || medicalRecordsError || patientsError || appointmentsError

  const handleRetry = useCallback(() => {
    if (bedsError) refetchBeds()
    if (admissionsError) refetchAdmissions()
    if (notesError) refetchNotes()
    if (medicalRecordsError) refetchMedicalRecords()
    if (patientsError) refetchPatients()
    if (appointmentsError) refetchAppointments()
  }, [bedsError, refetchBeds, admissionsError, refetchAdmissions, notesError, refetchNotes, medicalRecordsError, refetchMedicalRecords, patientsError, refetchPatients, appointmentsError, refetchAppointments])

  if (isLoading) {
    return <DataLoading message="Memuat data rawat inap..." />
  }

  if (combinedError) return <DataError error={combinedError} onRetry={handleRetry} />

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Status Bed & Kamar</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Kode Bed</TableHead>
                  <TableHead>Ward</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Pasien</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {beds.map((bed) => {
                  const assignedPatient = bed.assignedPatientId
                    ? patientMap.get(bed.assignedPatientId)
                    : undefined
                  return (
                    <TableRow key={bed.id}>
                      <TableCell>{bed.bedNumber}</TableCell>
                      <TableCell>{bed.ward}</TableCell>
                      <TableCell>{bed.status}</TableCell>
                      <TableCell>
                        {bed.assignedPatientId ? (
                          <div className="flex flex-col gap-1">
                            <span className="font-medium text-foreground">{assignedPatient?.name ?? "-"}</span>
                            <span className="text-xs text-muted-foreground">No. RM {assignedPatient?.noRM ?? "-"}</span>
                          </div>
                        ) : (
                          "-"
                        )}
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Form Registrasi Rawat Inap</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="space-y-1">
              <Label>Nama Pasien </Label>
              <Select value={admissionForm.patientId ?? ""} onValueChange={(value) => handlePatientSelect(value)}>
                <SelectTrigger>
                  <SelectValue placeholder="Pilih pasien dari rekam medis" />
                </SelectTrigger>
                <SelectContent>
                  {filteredPatientSelection.length === 0 ? (
                    <SelectItem value="_no_match_" disabled>
                      Tidak ada pasien yang cocok
                    </SelectItem>
                  ) : (
                    filteredPatientSelection.map((option) => {
                      return (
                        <SelectItem key={`${option.patientId}-${option.recordId ?? "base"}`} value={option.patientId}>
                          <div className="flex flex-col gap-1">
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-semibold text-sm text-foreground">{option.patientName}</span>
                              {option.patientAgeLabel && (
                                <span className="text-xs text-muted-foreground">Umur {option.patientAgeLabel}</span>
                              )}
                            </div>
                            <div className="flex flex-wrap gap-3 text-xs text-muted-foreground">
                              {option.patientNoRM && <span>No. RM {option.patientNoRM}</span>}
                              {option.diagnosis && <span>Diagnosis: {option.diagnosis}</span>}
                            </div>
                            {(option.attendingDoctorName || option.admissionDate) && (
                              <div className="text-xs text-muted-foreground flex flex-wrap gap-2">
                                {option.attendingDoctorName && <span>Dokter PJ: {option.attendingDoctorName}</span>}
                                {option.admissionDate && (
                                  <span>Tanggal masuk: {formatAdmissionDate(option.admissionDate)}</span>
                                )}
                              </div>
                            )}
                          </div>
                        </SelectItem>
                      )
                    })
                  )}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label>Status pasien</Label>
              <Select
                value={admissionForm.status ?? "ongoing"}
                onValueChange={(value) => setAdmissionForm({ ...admissionForm, status: value as InpatientAdmission["status"] })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Pilih status pasien" />
                </SelectTrigger>
                <SelectContent>
                  {statusOptions.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1 lg:col-span-2">
              <Label>Dokter </Label>
              <Input
                value={admissionForm.attendingDoctorName ?? ""}
                onChange={(event) =>
                  setAdmissionForm({ ...admissionForm, attendingDoctorName: event.target.value })
                }
                placeholder="Masukkan nama Dokter DJP"
              />
            </div>
          </div>
          <div className="space-y-1">
            <Label>Pilih Bed</Label>
            <Select
              value={admissionForm.bedId}
              onValueChange={(value) => setAdmissionForm({ ...admissionForm, bedId: value })}
              disabled={admissionForm.status !== "ongoing"}
            >
              <SelectTrigger>
                <SelectValue placeholder="Bed tersedia" />
              </SelectTrigger>
              <SelectContent>
                {beds
                  .filter((bed) => bed.status === "available")
                  .map((bed) => (
                    <SelectItem key={bed.id} value={bed.id}>
                      {bed.bedNumber} - {bed.ward}
                    </SelectItem>
                  ))}
              </SelectContent>
            </Select>
            {admissionForm.status !== "ongoing" && (
              <p className="text-xs text-muted-foreground">Bed hanya diperlukan kalau pasien masuk ranap</p>
            )}
          </div>
          <div className="space-y-1">
            <Label>Keterangan</Label>
            <Textarea
              value={admissionForm.notes}
              onChange={(event) => setAdmissionForm({ ...admissionForm, notes: event.target.value })}
              placeholder="Catatan rawat inap"
            />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button onClick={handleAssignBed}>
              {editingAdmissionId ? "Perbarui Rawat Inap" : "Simpan Rawat Inap"}
            </Button>
            {editingAdmissionId && (
              <Button variant="outline" onClick={resetAdmissionForm}>
                Batal
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Daftar Pasien Rawat Inap</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Pasien</TableHead>
                  <TableHead>Bed</TableHead>
                  <TableHead>Dokter</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Catatan</TableHead>
                  <TableHead>Aksi</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {admissions.map((admission) => {
                  const relatedPatient = patientMap.get(admission.patientId)
                  const patientAgeLabel = formatPatientAge(relatedPatient?.birthDate)
                  const savedDoctorName = admission.attendingDoctorName
                  const visitDoctorName = latestVisitDoctorByPatient.get(admission.patientId)?.doctorName
                  const recordDoctorName = latestMedicalRecordByPatient.get(admission.patientId)?.doctorName
                  const appointmentDoctorName = firstAppointmentByPatient.get(admission.patientId)?.doctorName
                  const displayedDoctorName =
                    savedDoctorName ?? visitDoctorName ?? recordDoctorName ?? appointmentDoctorName ?? "-"
                  return (
                    <TableRow key={admission.id}>
                      <TableCell>
                        <div className="flex flex-col gap-0">
                          <span>{admission.patientName}</span>
                          <span className="text-xs text-muted-foreground">
                            No. RM {relatedPatient?.noRM ?? "-"}
                          </span>
                          <span className="text-xs text-muted-foreground">
                            Umur {patientAgeLabel ?? "-"}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell>{admission.bedNumber || "-"}</TableCell>
                      <TableCell>{displayedDoctorName}</TableCell>
                      <TableCell>{statusLabels[admission.status] ?? admission.status}</TableCell>
                      <TableCell>{admission.notes ?? "-"}</TableCell>
                      <TableCell className="space-y-2">
                        {admission.status === "discharged" ? (
                          <span className="text-sm text-muted-foreground">Sudah pulang</span>
                        ) : (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => void handleDischarge(admission.id)}
                            disabled={dischargingAdmissionId === admission.id}
                          >
                            {dischargingAdmissionId === admission.id ? "Memproses..." : "Pulangkan"}
                          </Button>
                        )}
                        <div className="flex gap-2">
                          <Button size="sm" variant="ghost" onClick={() => handleEditAdmission(admission)}>
                            Edit
                          </Button>
                          <Button size="sm" variant="destructive" onClick={() => void handleDeleteAdmission(admission.id)}>
                            Hapus
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Catatan Visit Dokter</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-3 gap-4">
            <div className="space-y-1">
              <Label>Pilih Pasien</Label>
              <Select
                value={visitForm.admissionId}
                onValueChange={(value) => setVisitForm({ ...visitForm, admissionId: value })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Pilih pasien" />
                </SelectTrigger>
                <SelectContent>
                  {admissions.map((admission) => (
                    <SelectItem key={admission.id} value={admission.id}>
                      {admission.patientName}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label>Dokter DJP Konsulen</Label>
              <Input
                value={visitForm.doctorName}
                onChange={(event) => setVisitForm({ ...visitForm, doctorName: event.target.value })}
              />
            </div>
            <div className="space-y-1">
              <Label>&nbsp;</Label>
              <div className="flex flex-wrap gap-2">
                <Button onClick={handleVisitNote}>
                  {editingVisitNoteId ? "Perbarui Catatan" : "Tambah Catatan"}
                </Button>
                {editingVisitNoteId && (
                  <Button variant="outline" onClick={resetVisitForm}>
                    Batal
                  </Button>
                )}
              </div>
            </div>
          </div>
          <Textarea
            value={visitForm.note}
            onChange={(event) => setVisitForm({ ...visitForm, note: event.target.value })}
            placeholder="Catatan perkembangan pasien"
          />
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Pasien</TableHead>
                  <TableHead>Dokter</TableHead>
                  <TableHead>Tanggal</TableHead>
                  <TableHead>Catatan</TableHead>
                  <TableHead>Aksi</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {notes.map((note) => {
                  const relatedAdmission = admissionMap.get(note.admissionId)
                  const visitPatient = relatedAdmission ? patientMap.get(relatedAdmission.patientId) : undefined
                  const visitAgeLabel = formatPatientAge(visitPatient?.birthDate)
                  return (
                    <TableRow key={note.id}>
                      <TableCell>
                        <div className="flex flex-col gap-0">
                          <span>{relatedAdmission?.patientName ?? "-"}</span>
                          <span className="text-xs text-muted-foreground">
                            No. RM {visitPatient?.noRM ?? "-"}
                          </span>
                          <span className="text-xs text-muted-foreground">
                            Umur {visitAgeLabel ?? "-"}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-col gap-0">
                          <span>{note.doctorName}</span>
                          <span className="text-xs text-muted-foreground">
                            Penanggung jawab: {relatedAdmission?.attendingDoctorName ?? "-"}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell>{note.date}</TableCell>
                      <TableCell>{note.note}</TableCell>
                      <TableCell className="flex gap-2">
                        <Button size="sm" variant="ghost" onClick={() => handleEditVisitNote(note)}>
                          Edit
                        </Button>
                        <Button size="sm" variant="destructive" onClick={() => void handleDeleteVisitNote(note.id)}>
                          Hapus
                        </Button>
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
