"use client"

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { DataError, DataLoading, useClinicData } from "@/hooks/use-clinic-data";
import type {
    Bed,
    DoctorVisitNote,
    InpatientAdmission,
    Patient
} from "@/lib/auth-types";
import {
    createAdmission,
    createVisitNote,
    deleteAdmission,
    deleteVisitNote,
    dischargeAdmission,
    updateAdmission,
    updateVisitNote
} from "@/lib/clinic-utils";
import { FileText } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";

const rawatInapTabs = ["kamar", "penerimaan", "perawatan", "penyelesaian", "riwayat"] as const
type RawatInapTab = (typeof rawatInapTabs)[number]

const getInitialRawatInapTab = (): RawatInapTab => {
  if (typeof window === "undefined") return "kamar"
  const tab = new URLSearchParams(window.location.search).get("tab")
  return rawatInapTabs.includes(tab as RawatInapTab) ? (tab as RawatInapTab) : "kamar"
}

const statusLabels: Record<InpatientAdmission["status"], string> = {
  ongoing: "Ranap (sedang dirawat)",
  discharged: "Pulang dalam keadaan sehat",
  pending: "Menunggu keputusan dokter",
  referred: "Dirujuk",
  deceased: "Meninggal",
}

const terminalAdmissionStatuses: InpatientAdmission["status"][] = ["discharged", "referred", "deceased"]

type AdmissionFormState = Partial<InpatientAdmission> & { patientNoRM?: string }

const initialAdmissionForm: AdmissionFormState = {
  patientId: "",
  patientName: "",
  bedId: "",
  ward: "",
  attendingDoctorName: "",
  attendingDoctorId: "",
  notes: "",
  status: "pending",
  patientNoRM: "",
}

const initialVisitForm: Partial<DoctorVisitNote> = {
  admissionId: "",
  doctorName: "",
  note: "",
};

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
  const { data: patients = [], loading: patientsLoading, error: patientsError, refetch: refetchPatients } = useClinicData<Patient>("patients")

  const [dischargingAdmissionId, setDischargingAdmissionId] = useState<string | null>(null)
  const [admissionForm, setAdmissionForm] = useState<AdmissionFormState>(initialAdmissionForm)
  const [visitForm, setVisitForm] = useState<Partial<DoctorVisitNote>>(initialVisitForm)
  const [editingAdmissionId, setEditingAdmissionId] = useState<string | null>(null)
  const [editingVisitNoteId, setEditingVisitNoteId] = useState<string | null>(null)
  const [activeTab, setActiveTab] = useState<RawatInapTab>(getInitialRawatInapTab)

  useEffect(() => {
    setActiveTab(getInitialRawatInapTab())
  }, [])

  const handleTabChange = (value: string) => {
    if (!rawatInapTabs.includes(value as RawatInapTab)) return
    const nextTab = value as RawatInapTab
    setActiveTab(nextTab)
    const nextUrl = new URL(window.location.href)
    nextUrl.searchParams.set("tab", nextTab)
    window.history.replaceState(null, "", `${nextUrl.pathname}${nextUrl.search}`)
  }

  const patientMap = useMemo(() => new Map(patients.map((patient) => [patient.id, patient])), [patients])
  const admissionMap = useMemo(
    () => new Map(admissions.map((admission) => [admission.id, admission])),
    [admissions]
  )
  
  const pendingAdmissions = useMemo(() => admissions.filter(a => a.status === 'pending'), [admissions]);
  const ongoingAdmissions = useMemo(() => admissions.filter(a => a.status === "ongoing"), [admissions]);
  const completedAdmissions = useMemo(
    () => admissions.filter(a => terminalAdmissionStatuses.includes(a.status)),
    [admissions]
  );
  const availableBedCount = useMemo(() => beds.filter((bed) => bed.status === "available").length, [beds])
  const occupiedBedCount = useMemo(() => beds.filter((bed) => bed.status === "occupied").length, [beds])

  const refresh = async () => {
    await Promise.all([
      refetchBeds(),
      refetchAdmissions(),
      refetchNotes(),
      refetchPatients(),
    ])
  }

  const handleSelectPending = (admission: InpatientAdmission) => {
    setEditingAdmissionId(admission.id);
    setAdmissionForm({
      ...admission,
      status: 'ongoing', // Default to ongoing when admitting
      patientNoRM: patientMap.get(admission.patientId)?.noRM,
    });
    // Scroll to the form for better UX
    document.getElementById('admission-form')?.scrollIntoView({ behavior: 'smooth' });
  }

  const resetAdmissionForm = () => {
    setAdmissionForm(initialAdmissionForm)
    setEditingAdmissionId(null)
  }

  const resetVisitForm = () => {
    setVisitForm(initialVisitForm)
    setEditingVisitNoteId(null)
  }

  const handleSaveAdmission = async () => {
    if (!editingAdmissionId) {
      // Creating new admissions should be done from Ruang Pemeriksaan by recommending inpatient care.
      // This form is now primarily for processing pending admissions.
      // For now, we can keep the creation logic for admin flexibility, but clarify its purpose.
      if (!admissionForm.patientId) {
        window.alert("Pilih pasien terlebih dahulu.");
        return;
      }
      await createAdmission(admissionForm);
      resetAdmissionForm();
      await refresh();
      return;
    }

    const bed = beds.find((item) => item.id === admissionForm.bedId);

    const { patientNoRM: _, ...restForm } = admissionForm
    const payload: Partial<InpatientAdmission> = {
      ...restForm,
      bedId: bed?.id ?? "",
      bedNumber: bed?.bedNumber ?? "",
    };
    await updateAdmission(editingAdmissionId, payload);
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

  const handleDischarge = async (
    admissionId: string,
    disposition: "discharged" | "referred" | "deceased" = "discharged"
  ) => {
    const message =
      disposition === "deceased"
        ? "Tandai pasien rawat inap ini sebagai meninggal?"
        : disposition === "referred"
          ? "Tandai pasien rawat inap ini sebagai dirujuk?"
          : "Pulangkan pasien rawat inap ini?"

    if (!window.confirm(message)) return

    setDischargingAdmissionId(admissionId)
    try {
      await dischargeAdmission(admissionId, disposition)
      await refresh()
    } catch (error) {
      console.error("Gagal memulangkan pasien rawat inap", error)
    } finally {
      setDischargingAdmissionId(null)
    }
  }

  const isLoading = bedsLoading || admissionsLoading || notesLoading || patientsLoading
  const combinedError = bedsError || admissionsError || notesError || patientsError

  const handleRetry = useCallback(() => {
    if (bedsError) refetchBeds()
    if (admissionsError) refetchAdmissions()
    if (notesError) refetchNotes()
    if (patientsError) refetchPatients()
  }, [bedsError, refetchBeds, admissionsError, refetchAdmissions, notesError, refetchNotes, patientsError, refetchPatients])

  if (isLoading) {
    return <DataLoading message="Memuat data rawat inap..." />
  }

  if (combinedError) return <DataError error={combinedError} onRetry={handleRetry} />

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-muted-foreground">Bed Tersedia</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{availableBedCount}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-muted-foreground">Bed Terisi</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{occupiedBedCount}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-muted-foreground">Menunggu Admisi</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{pendingAdmissions.length}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-muted-foreground">Sedang Dirawat</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{ongoingAdmissions.length}</div>
          </CardContent>
        </Card>
      </div>

      <Tabs value={activeTab} onValueChange={handleTabChange} className="space-y-6">
        <TabsList className="grid w-full grid-cols-2 md:grid-cols-5">
          <TabsTrigger value="kamar">Kamar</TabsTrigger>
          <TabsTrigger value="penerimaan">Penerimaan</TabsTrigger>
          <TabsTrigger value="perawatan">Perawatan</TabsTrigger>
          <TabsTrigger value="penyelesaian">Penyelesaian</TabsTrigger>
          <TabsTrigger value="riwayat">Riwayat</TabsTrigger>
        </TabsList>

        <TabsContent value="kamar" className="space-y-6">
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
        </TabsContent>

        <TabsContent value="penerimaan" className="space-y-6">
      <Card id="admission-form">
        <CardHeader>
          <CardTitle>{editingAdmissionId ? "Form Penerimaan/Update Rawat Inap" : "Form Registrasi Manual"}</CardTitle>
          <p className="text-sm text-muted-foreground">
            {editingAdmissionId
              ? `Proses penerimaan untuk pasien ${admissionForm.patientName || ''}. Pilih bed untuk melanjutkan.`
              : "Gunakan form ini untuk registrasi manual. Idealnya, pasien masuk dari daftar 'Menunggu Penerimaan'."}
          </p>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1">
              <Label>Nama Pasien</Label>
              <Input
                value={admissionForm.patientName ?? ""}
                disabled
                placeholder="Pilih pasien dari daftar tunggu"
              />
            </div>
            <div className="space-y-1">
              <Label>No. Rekam Medis</Label>
              <Input
                value={admissionForm.patientNoRM ?? ""}
                disabled
                placeholder="-"
              />
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1">
              <Label>Dokter Penanggung Jawab (DPJP)</Label>
              <Input
                value={admissionForm.attendingDoctorName ?? ""}
                onChange={(event) =>
                  setAdmissionForm({ ...admissionForm, attendingDoctorName: event.target.value })
                }
                placeholder="Nama dokter yang merekomendasikan"
                disabled={!editingAdmissionId}
              />
            </div>
            <div className="space-y-1">
              <Label>Pilih Bed</Label>
              <Select
                value={admissionForm.bedId}
                onValueChange={(value) => setAdmissionForm({ ...admissionForm, bedId: value })}
                disabled={!editingAdmissionId}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Pilih bed yang tersedia" />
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
            </div>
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
            <Button onClick={handleSaveAdmission} disabled={!editingAdmissionId}>
              {editingAdmissionId ? "Selesaikan Penerimaan & Simpan" : "Simpan (Manual)"}
            </Button>
            {editingAdmissionId && (
              <Button variant="outline" onClick={resetAdmissionForm}>
                Batal
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      <Alert>
        <FileText className="h-4 w-4" />
        <AlertTitle>Alur Kerja Rekomendasi</AlertTitle>
        <AlertDescription>
          Untuk menambahkan pasien ke daftar "Menunggu Penerimaan", dokter harus memilih keputusan <strong>Perlu Rawat Inap</strong> dari modul <strong>Ruang Pemeriksaan</strong>.
          Ini akan secara otomatis membuat entri dengan status "pending".
        </AlertDescription>
      </Alert>

      <Card>
        <CardHeader>
          <CardTitle>Pasien Menunggu Penerimaan</CardTitle>
          <p className="text-sm text-muted-foreground">
            Pasien yang telah direkomendasikan untuk rawat inap oleh dokter dan menunggu penempatan bed.
          </p>
        </CardHeader>
        <CardContent>
          {pendingAdmissions.length > 0 ? (
            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Pasien</TableHead>
                    <TableHead>Dokter Perekomendasi</TableHead>
                    <TableHead>Tanggal Rekomendasi</TableHead>
                    <TableHead>Aksi</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {pendingAdmissions.map((admission) => (
                    <TableRow key={admission.id}>
                      <TableCell>{admission.patientName}</TableCell>
                      <TableCell>{admission.attendingDoctorName ?? '-'}</TableCell>
                      <TableCell>{new Date(admission.admittedAt).toLocaleDateString('id-ID')}</TableCell>
                      <TableCell><Button size="sm" onClick={() => handleSelectPending(admission)}>Proses Penerimaan</Button></TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          ) : <p className="text-sm text-muted-foreground">Tidak ada pasien yang menunggu penerimaan.</p>}
        </CardContent>
      </Card>
        </TabsContent>

        <TabsContent value="perawatan" className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Pasien Sedang Dirawat</CardTitle>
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
                {ongoingAdmissions.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                      Tidak ada pasien yang sedang dirawat.
                    </TableCell>
                  </TableRow>
                ) : ongoingAdmissions.map((admission) => {
                  const relatedPatient = patientMap.get(admission.patientId)
                  const patientAgeLabel = formatPatientAge(relatedPatient?.birthDate)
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
                      <TableCell>{admission.attendingDoctorName ?? '-'}</TableCell>
                      <TableCell>{statusLabels[admission.status] ?? admission.status}</TableCell>
                      <TableCell>{admission.notes ?? "-"}</TableCell>
                      <TableCell>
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
                  {ongoingAdmissions.map((admission) => (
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
        </TabsContent>

        <TabsContent value="penyelesaian" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Pulang / Meninggal / Rujuk</CardTitle>
              <p className="text-sm text-muted-foreground">
                Akhiri episode rawat inap. Bed pasien akan otomatis dilepas setelah status keluar disimpan.
              </p>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Pasien</TableHead>
                      <TableHead>Bed</TableHead>
                      <TableHead>Dokter</TableHead>
                      <TableHead>Catatan</TableHead>
                      <TableHead>Aksi Keluar</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {ongoingAdmissions.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={5} className="text-center py-8 text-muted-foreground">
                          Tidak ada pasien aktif yang perlu diselesaikan.
                        </TableCell>
                      </TableRow>
                    ) : ongoingAdmissions.map((admission) => (
                      <TableRow key={admission.id}>
                        <TableCell>{admission.patientName}</TableCell>
                        <TableCell>{admission.bedNumber || "-"}</TableCell>
                        <TableCell>{admission.attendingDoctorName ?? "-"}</TableCell>
                        <TableCell>{admission.notes ?? "-"}</TableCell>
                        <TableCell>
                          <div className="flex flex-wrap gap-2">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => void handleDischarge(admission.id, "discharged")}
                              disabled={dischargingAdmissionId === admission.id}
                            >
                              Pulangkan
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => void handleDischarge(admission.id, "referred")}
                              disabled={dischargingAdmissionId === admission.id}
                            >
                              Rujuk
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => void handleDischarge(admission.id, "deceased")}
                              disabled={dischargingAdmissionId === admission.id}
                            >
                              Meninggal
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="riwayat" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Riwayat Rawat Inap</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Pasien</TableHead>
                      <TableHead>Bed</TableHead>
                      <TableHead>Dokter</TableHead>
                      <TableHead>Status Akhir</TableHead>
                      <TableHead>Tanggal Keluar</TableHead>
                      <TableHead>Catatan</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {completedAdmissions.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                          Belum ada riwayat rawat inap selesai.
                        </TableCell>
                      </TableRow>
                    ) : completedAdmissions.map((admission) => (
                      <TableRow key={admission.id}>
                        <TableCell>{admission.patientName}</TableCell>
                        <TableCell>{admission.bedNumber || "-"}</TableCell>
                        <TableCell>{admission.attendingDoctorName ?? "-"}</TableCell>
                        <TableCell>{statusLabels[admission.status] ?? admission.status}</TableCell>
                        <TableCell>
                          {admission.dischargedAt
                            ? new Date(admission.dischargedAt).toLocaleDateString("id-ID")
                            : "-"}
                        </TableCell>
                        <TableCell>{admission.notes ?? "-"}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}
