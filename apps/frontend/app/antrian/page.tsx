"use client"

import React from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { DataError, DataLoading, useClinicData } from "@/hooks/use-clinic-data";
import { useToast } from "@/hooks/use-toast";
import type { Appointment, Doctor, Patient, Service, VitalSigns } from "@/lib/auth-types";
import { getCurrentUser } from "@/lib/auth-utils";
import {
    createPatient,
    deleteAppointment,
    formatDate,
    generateNoRM,
    getNextQueueNumber,
    registerVisitWorkflow,
    startVisitExamWorkflow,
    updateAppointment,
} from "@/lib/clinic-utils";
import {
    CalendarDays,
    CheckCircle2,
    ChevronDown,
    ClipboardPlus,
    Clock,
    Edit,
    Play,
    Plus,
    Search,
    Stethoscope,
    Timer,
    Trash2,
    UserCheck,
    XCircle
} from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { PatientCombobox } from "../laboratorium/patient-combobox";

const statusColors: Record<string, string> = {
  Menunggu: "bg-chart-4 text-foreground",
  Dipanggil: "bg-chart-1 text-primary-foreground",
  Diperiksa: "bg-primary text-primary-foreground",
  Selesai: "bg-chart-2 text-foreground",
  Batal: "bg-destructive text-destructive-foreground",
}

type AppointmentForm = {
  patientId: string
  doctorId: string
  serviceIds: string[]
  date: string
  time: string
  notes: string
}

type TriageForm = VitalSigns & {
  complaints: string
  notes: string
}

type QuickPatientForm = {
  name: string
  nik: string
  birthDate: string
  gender: "Laki-laki" | "Perempuan"
  address: string
  phone: string
  email?: string
  bloodType?: "A" | "B" | "AB" | "O" | ""
  allergies?: string
  emergencyContact?: string
  emergencyPhone?: string
}

type PatientEntryMode = "existing" | "new"

const getLocalDateKey = (date = new Date()) => {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, "0")
  const day = String(date.getDate()).padStart(2, "0")
  return `${year}-${month}-${day}`
}

const normalizeDateKey = (value: string) => value.slice(0, 10)

const createEmptyForm = (): AppointmentForm => ({
  patientId: "",
  doctorId: "",
  serviceIds: [],
  date: getLocalDateKey(),
  time: "08:00",
  notes: "",
})

const createEmptyTriageForm = (): TriageForm => ({
  bloodPressure: "",
  heartRate: "",
  temperature: "",
  weight: "",
  height: "",
  respiratoryRate: "",
  complaints: "",
  notes: "",
})

const createEmptyQuickPatientForm = (): QuickPatientForm => ({
  name: "",
  nik: "",
  birthDate: "",
  gender: "Laki-laki",
  address: "",
  phone: "",
  email: "",
  bloodType: "",
  allergies: "",
  emergencyContact: "",
  emergencyPhone: "",
})

const normalizeText = (value: string) => value.trim().toLowerCase()
const normalizeDigits = (value: string) => value.replace(/\D/g, "")

export default function AntrianPage() {
  const searchParams = useSearchParams();
  const router = useRouter()
  const { toast } = useToast()
  const { data: appointments = [], loading: appointmentsLoading, error: appointmentsError, refetch: refetchAppointments } = useClinicData<Appointment>("appointments")
  const { data: patients = [], loading: patientsLoading, error: patientsError, refetch: refetchPatients } = useClinicData<Patient>("patients")
  const { data: doctors = [], loading: doctorsLoading, error: doctorsError, refetch: refetchDoctors } = useClinicData<Doctor>("doctors")
  const { data: services = [], loading: servicesLoading, error: servicesError, refetch: refetchServices } = useClinicData<Service>("services")
  const [selectedDate, setSelectedDate] = useState(getLocalDateKey())
  const [queueSearchTerm, setQueueSearchTerm] = useState("")
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [patientEntryMode, setPatientEntryMode] = useState<PatientEntryMode>("existing")
  const [formData, setFormData] = useState<AppointmentForm>(createEmptyForm())
  const [newPatientForm, setNewPatientForm] = useState<QuickPatientForm>(createEmptyQuickPatientForm())
  const [isCreatingPatient, setIsCreatingPatient] = useState(false)
  const [editingAppointment, setEditingAppointment] = useState<Appointment | null>(null)
  const [triageAppointment, setTriageAppointment] = useState<Appointment | null>(null)
  const [triageForm, setTriageForm] = useState<TriageForm>(createEmptyTriageForm())

  useEffect(() => {
    const user = getCurrentUser()
    if (!user) {
      router.push("/login")
    }

    // Handle action from other pages (e.g., from pasien/page.tsx)
    const action = searchParams.get('action');
    const patientId = searchParams.get('patientId');
    if (action === 'daftar' && patientId) {
      openCreateDialog(patientId);
      // Clean up URL params after use
      const newUrl = window.location.pathname;
      window.history.replaceState({}, '', newUrl);
    }
  }, [router])

  const loadData = useCallback(async () => {
    await Promise.all([
      refetchPatients(),
      refetchDoctors(),
      refetchServices(),
      refetchAppointments(),
    ])
  }, [refetchPatients, refetchDoctors, refetchServices, refetchAppointments])

  useEffect(() => {
    const interval = setInterval(() => {
      void loadData()
    }, 30000) // Polling every 30s to be less aggressive
    return () => clearInterval(interval)
  }, [loadData])

  const selectedServiceNames = useMemo(() => {
    if (formData.serviceIds.length === 0) {
      return []
    }
    return services
      .filter((service) => formData.serviceIds.includes(service.id))
      .map((service) => service.name)
  }, [formData.serviceIds, services])

  const toggleServiceSelection = (serviceId: string, shouldSelect: boolean) => {
    setFormData((prev) => {
      const nextIds = shouldSelect
        ? Array.from(new Set([...prev.serviceIds, serviceId]))
        : prev.serviceIds.filter((id) => id !== serviceId)
      return { ...prev, serviceIds: nextIds }
    })
  }

  const todayAppointments = appointments
    .filter((a) => normalizeDateKey(a.date) === selectedDate)
    .sort((a, b) => a.queueNumber - b.queueNumber)

  const normalizedQueueSearch = queueSearchTerm.trim().toLowerCase()

  const filteredAppointments = todayAppointments.filter((appointment) => {
    if (!normalizedQueueSearch) return true

    const queueText = appointment.queueNumber.toString()
    const searchable = [
      appointment.patientName,
      appointment.doctorName,
      appointment.serviceName,
      ...(appointment.serviceNames ?? []),
      queueText,
      appointment.status,
    ]
      .join(" ")
      .toLowerCase()

    return searchable.includes(normalizedQueueSearch)
  })

  const waitingAppointments = filteredAppointments.filter((a) => a.status === "Menunggu")
  const progressAppointments = filteredAppointments.filter(
    (a) => a.status === "Dipanggil" || a.status === "Diperiksa",
  )
  const completedAppointments = filteredAppointments.filter((a) => a.status === "Selesai")

  const waitingCount = todayAppointments.filter((a) => a.status === "Menunggu").length
  const inProgressCount = todayAppointments.filter(
    (a) => a.status === "Dipanggil" || a.status === "Diperiksa"
  ).length
  const completedCount = todayAppointments.filter((a) => a.status === "Selesai").length

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsCreatingPatient(true)

    let patient = patients.find((p) => p.id === formData.patientId)
    const doctor = doctors.find((d) => d.id === formData.doctorId)
    const selectedServices = services.filter((service) =>
      formData.serviceIds.includes(service.id),
    )

    if (!editingAppointment && patientEntryMode === "new") {
      const normalizedNik = normalizeDigits(newPatientForm.nik)
      const normalizedName = normalizeText(newPatientForm.name)
      const normalizedPhone = normalizeDigits(newPatientForm.phone)

      const duplicateByNik = patients.find(
        (item) => normalizeDigits(item.nik) !== "" && normalizeDigits(item.nik) === normalizedNik,
      )

      const duplicateByIdentity = patients.find(
        (item) =>
          normalizeText(item.name) === normalizedName &&
          item.birthDate === newPatientForm.birthDate &&
          normalizeDigits(item.phone) === normalizedPhone,
      )

      const existingPatient = duplicateByNik ?? duplicateByIdentity

      if (existingPatient) {
        patient = existingPatient
        setFormData((prev) => ({ ...prev, patientId: existingPatient.id }))
      } else {
        const noRM = await generateNoRM()
        const createdPatient = await createPatient({
          noRM,
          name: newPatientForm.name.trim(),
          nik: newPatientForm.nik.trim(),
          birthDate: newPatientForm.birthDate,
          gender: newPatientForm.gender,
          address: newPatientForm.address.trim(),
          phone: newPatientForm.phone.trim(),
          email: newPatientForm.email?.trim() || undefined,
          bloodType: newPatientForm.bloodType || undefined,
          allergies: newPatientForm.allergies?.trim() || undefined,
          emergencyContact: newPatientForm.emergencyContact?.trim() || undefined,
          emergencyPhone: newPatientForm.emergencyPhone?.trim() || undefined,
        })

        await refetchPatients()
        patient = createdPatient
        setFormData((prev) => ({ ...prev, patientId: createdPatient.id }))
      }
    }

    if (!patient || !doctor || selectedServices.length === 0) {
      setIsCreatingPatient(false)
      return
    }

    const primaryService = selectedServices[0]

    try {
      if (editingAppointment) {
        const queueNumber =
          formData.date === normalizeDateKey(editingAppointment.date)
            ? editingAppointment.queueNumber
            : await getNextQueueNumber(formData.date)

        await updateAppointment(editingAppointment.id, {
          patientId: patient.id,
          patientName: patient.name,
          doctorId: doctor.id,
          doctorName: doctor.name,
          serviceId: primaryService.id,
          serviceName: primaryService.name,
          serviceIds: selectedServices.map((service) => service.id),
          serviceNames: selectedServices.map((service) => service.name),
          date: formData.date,
          time: formData.time,
          notes: formData.notes || undefined,
          queueNumber,
          status: editingAppointment.status,
        })
      } else {
        await registerVisitWorkflow({
          patientId: patient.id,
          doctorId: doctor.id,
          serviceId: primaryService.id,
          serviceIds: selectedServices.map((service) => service.id),
          date: formData.date,
          time: formData.time,
          notes: formData.notes || undefined,
        })
      }

      await loadData()
      resetForm()
      toast({
        title: "Pendaftaran Berhasil",
        description: `${patient.name} berhasil didaftarkan ke antrian.`,
      })
    } catch (error) {
      console.error("Gagal menyimpan pendaftaran:", error)
      toast({
        title: "Gagal Menyimpan Pendaftaran",
        description: "Data belum tersimpan. Periksa kembali isian lalu coba lagi.",
        variant: "destructive",
      })
    } finally {
      setIsCreatingPatient(false)
    }
  }

  const resetForm = () => {
    setFormData(createEmptyForm())
    setPatientEntryMode("existing")
    setNewPatientForm(createEmptyQuickPatientForm())
    setEditingAppointment(null)
    setIsDialogOpen(false)
  }

  const handleDialogOpenChange = (open: boolean) => {
    setIsDialogOpen(open)
    if (!open) {
      setPatientEntryMode("existing")
      setEditingAppointment(null)
      setFormData(createEmptyForm())
      setNewPatientForm(createEmptyQuickPatientForm())
    }
  }

  const openCreateDialog = (preselectedPatientId?: string) => {
    setEditingAppointment(null)
    const newForm = createEmptyForm();
    if (preselectedPatientId) newForm.patientId = preselectedPatientId;
    setFormData(newForm);
    setPatientEntryMode("existing")
    setNewPatientForm(createEmptyQuickPatientForm())
    setIsDialogOpen(true)
  }

  const openEditDialog = (appointment: Appointment) => {
    setEditingAppointment(appointment)
    setPatientEntryMode("existing")
    setNewPatientForm(createEmptyQuickPatientForm())
    setFormData({
      patientId: appointment.patientId,
      doctorId: appointment.doctorId,
      serviceIds: appointment.serviceIds ?? [appointment.serviceId],
      date: normalizeDateKey(appointment.date),
      time: appointment.time,
      notes: appointment.notes ?? "",
    })
    setIsDialogOpen(true)
  }

  const updateStatus = async (id: string, status: Appointment["status"]) => {
    try {
      await updateAppointment(id, { status })
      await loadData()
    } catch (error) {
      console.error("Gagal memperbarui status kunjungan:", error)
      toast({
        title: "Status Kunjungan Belum Berubah",
        description: "Perubahan status gagal disimpan. Silakan coba kembali.",
        variant: "destructive",
      })
      throw error
    }
  }

  const handleStartExamination = async (appointmentId: string) => {
    try {
      await startVisitExamWorkflow(appointmentId)
      await loadData()
      router.push(`/pemeriksaan?appointmentId=${appointmentId}`)
    } catch {
      toast({
        title: "Gagal Memulai Pemeriksaan",
        description: "Status kunjungan tidak dapat dipindahkan ke pemeriksaan.",
        variant: "destructive",
      })
    }
  }

  const handleContinueExamination = (appointmentId: string) => {
    router.push(`/pemeriksaan?appointmentId=${appointmentId}`)
  }

  const openTriageDialog = (appointment: Appointment) => {
    setTriageAppointment(appointment)
    setTriageForm({
      bloodPressure: appointment.triage?.vitalSigns.bloodPressure ?? "",
      heartRate: appointment.triage?.vitalSigns.heartRate ?? "",
      temperature: appointment.triage?.vitalSigns.temperature ?? "",
      weight: appointment.triage?.vitalSigns.weight ?? "",
      height: appointment.triage?.vitalSigns.height ?? "",
      respiratoryRate: appointment.triage?.vitalSigns.respiratoryRate ?? "",
      complaints: appointment.triage?.complaints ?? "",
      notes: appointment.triage?.notes ?? "",
    })
  }

  const closeTriageDialog = () => {
    setTriageAppointment(null)
    setTriageForm(createEmptyTriageForm())
  }

  const handleTriageSubmit = async (event: React.FormEvent) => {
    event.preventDefault()
    if (!triageAppointment) return

    try {
      const currentUser = getCurrentUser()
      await updateAppointment(triageAppointment.id, {
        // Asesmen perawat menandai pasien sudah dipanggil dan siap diteruskan ke dokter.
        status: triageAppointment.status === "Menunggu" ? "Dipanggil" : triageAppointment.status,
        triage: {
          vitalSigns: {
            bloodPressure: triageForm.bloodPressure || undefined,
            heartRate: triageForm.heartRate || undefined,
            temperature: triageForm.temperature || undefined,
            weight: triageForm.weight || undefined,
            height: triageForm.height || undefined,
            respiratoryRate: triageForm.respiratoryRate || undefined,
          },
          complaints: triageForm.complaints || undefined,
          notes: triageForm.notes || undefined,
          nurseName: currentUser?.name,
          recordedAt: new Date().toISOString(),
        },
      })
      await loadData()
      closeTriageDialog()
      toast({
        title: "Asesmen Awal Tersimpan",
        description: `${triageAppointment.patientName} siap diteruskan ke pemeriksaan dokter.`,
      })
    } catch (error) {
      console.error("Gagal menyimpan asesmen awal:", error)
      toast({
        title: "Asesmen Belum Tersimpan",
        description: "Data pasien dan tanda vital belum berhasil disimpan. Silakan coba kembali.",
        variant: "destructive",
      })
    }
  }

  const handleDeleteAppointment = async (id: string) => {
    if (!confirm("Yakin ingin menghapus antrian ini?")) return
    await deleteAppointment(id)
    await loadData()
  }

  const getNextStatus = (current: Appointment["status"]): Appointment["status"] | null => {
    switch (current) {
      case "Menunggu":
        return "Dipanggil"
      default:
        return null
    }
  }

  const isLoading = appointmentsLoading || patientsLoading || doctorsLoading || servicesLoading
  const combinedError = appointmentsError || patientsError || doctorsError || servicesError

  const handleRetry = useCallback(() => {
    if (appointmentsError) refetchAppointments()
    if (patientsError) refetchPatients()
    if (doctorsError) refetchDoctors()
    if (servicesError) refetchServices()
  }, [appointmentsError, refetchAppointments, patientsError, refetchPatients, doctorsError, refetchDoctors, servicesError, refetchServices])

  if (isLoading) return <DataLoading message="Memuat data antrian..." />

  if (combinedError) return <DataError error={combinedError} onRetry={handleRetry} />

  const isNewPatientIncomplete =
    !newPatientForm.name.trim() ||
    !newPatientForm.nik.trim() ||
    !newPatientForm.birthDate ||
    !newPatientForm.address.trim() ||
    !newPatientForm.phone.trim()

  const isSubmitDisabled =
    (patientEntryMode === "existing" ? !formData.patientId : isNewPatientIncomplete) ||
    !formData.doctorId ||
    formData.serviceIds.length === 0 ||
    isCreatingPatient

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:justify-between md:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Pendaftaran Pasien</h1>
          <p className="text-muted-foreground text-sm">
            Tambah pasien baru, pendaftaran kunjungan, dan pemantauan antrian
          </p>
        </div>
        <Dialog open={isDialogOpen} onOpenChange={handleDialogOpenChange}>
          <DialogTrigger asChild>
            <Button onClick={() => openCreateDialog()}>
              <Plus className="w-4 h-4 mr-2" />
              Mulai Pendaftaran
            </Button>
          </DialogTrigger>
          <DialogContent className="w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-[1.75rem] border border-border/70 bg-background/90 p-6 shadow-[0_30px_60px_rgba(15,23,42,0.25)] backdrop-blur">
            <DialogHeader>
              <DialogTitle>
                {editingAppointment ? "Edit Data Pendaftaran" : "Form Pendaftaran Pasien"}
              </DialogTitle>
              <DialogDescription>
                {editingAppointment
                  ? "Perbarui detail pasien dan layanan yang dijadwalkan."
                  : "Pilih pasien, dokter, dan layanan untuk membuat pendaftaran kunjungan"}
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-5">
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <Label>Pasien *</Label>
                  {!editingAppointment ? (
                    <div className="flex items-center gap-2">
                      <Button
                        type="button"
                        size="sm"
                        variant={patientEntryMode === "existing" ? "default" : "outline"}
                        onClick={() => setPatientEntryMode("existing")}
                      >
                        Pasien Lama
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant={patientEntryMode === "new" ? "default" : "outline"}
                        onClick={() => setPatientEntryMode("new")}
                      >
                        Pasien Baru
                      </Button>
                    </div>
                  ) : null}
                </div>

                {(editingAppointment || patientEntryMode === "existing") && (
                  <PatientCombobox
                    patients={patients}
                    value={formData.patientId}
                    onValueChange={(value) => setFormData({ ...formData, patientId: value })}
                    placeholder="Cari dan pilih pasien..."
                    disabled={!!editingAppointment}
                  />
                )}
                {!editingAppointment && patientEntryMode === "new" && (
                  <div className="grid grid-cols-1 sm:grid-cols-6 gap-x-5 gap-y-3 rounded-3xl border border-border/60 bg-surface/40 p-5 items-start">
                    <div className="sm:col-span-2 space-y-1">
                      <Label htmlFor="new-patient-name">Nama Lengkap *</Label>
                      <Input
                        id="new-patient-name"
                        value={newPatientForm.name}
                        onChange={(event) =>
                          setNewPatientForm((prev) => ({ ...prev, name: event.target.value }))
                        }
                        required
                      />
                    </div>
                    <div className="sm:col-span-2 space-y-1">
                      <Label htmlFor="new-patient-nik">NIK *</Label>
                      <Input
                        id="new-patient-nik"
                        value={newPatientForm.nik}
                        onChange={(event) =>
                          setNewPatientForm((prev) => ({ ...prev, nik: event.target.value }))
                        }
                        maxLength={16}
                        required
                      />
                    </div>
                    <div className="sm:col-span-2 space-y-1">
                      <Label htmlFor="new-patient-birthDate">Tanggal Lahir *</Label>
                      <Input
                        id="new-patient-birthDate"
                        type="date"
                        value={newPatientForm.birthDate}
                        onChange={(event) =>
                          setNewPatientForm((prev) => ({ ...prev, birthDate: event.target.value }))
                        }
                        required
                      />
                    </div>
                    <div className="sm:col-span-2 space-y-1">
                      <Label htmlFor="new-patient-gender">Jenis Kelamin *</Label>
                      <Select
                        value={newPatientForm.gender}
                        onValueChange={(value) =>
                          setNewPatientForm((prev) => ({
                            ...prev,
                            gender: value as "Laki-laki" | "Perempuan",
                          }))
                        }
                      >
                        <SelectTrigger id="new-patient-gender">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="Laki-laki">Laki-laki</SelectItem>
                          <SelectItem value="Perempuan">Perempuan</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="sm:col-span-2 space-y-1">
                      <Label htmlFor="new-patient-phone">No. Telepon *</Label>
                      <Input
                        id="new-patient-phone"
                        value={newPatientForm.phone}
                        onChange={(event) =>
                          setNewPatientForm((prev) => ({ ...prev, phone: event.target.value }))
                        }
                        required
                      />
                    </div>
                    <div className="sm:col-span-2 space-y-1">
                      <Label htmlFor="new-patient-email">Email</Label>
                      <Input
                        id="new-patient-email"
                        type="email"
                        value={newPatientForm.email}
                        onChange={(event) =>
                          setNewPatientForm((prev) => ({ ...prev, email: event.target.value }))
                        }
                      />
                    </div>
                    <div className="sm:col-span-2 space-y-1">
                      <Label htmlFor="new-patient-bloodType">Golongan Darah</Label>
                      <Select
                        value={newPatientForm.bloodType || ""}
                        onValueChange={(value) =>
                          setNewPatientForm((prev) => ({ ...prev, bloodType: value as QuickPatientForm['bloodType'] }))
                        }
                      >
                        <SelectTrigger id="new-patient-bloodType">
                          <SelectValue placeholder="Pilih..." />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="A">A</SelectItem>
                          <SelectItem value="B">B</SelectItem>
                          <SelectItem value="AB">AB</SelectItem>
                          <SelectItem value="O">O</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="sm:col-span-4 space-y-1">
                      <Label htmlFor="new-patient-allergies">Alergi</Label>
                      <Input
                        id="new-patient-allergies"
                        value={newPatientForm.allergies}
                        onChange={(event) =>
                          setNewPatientForm((prev) => ({ ...prev, allergies: event.target.value }))
                        }
                        placeholder="Contoh: Penisilin, Udang"
                      />
                    </div>
                    <div className="sm:col-span-3 space-y-1">
                      <Label htmlFor="new-patient-emergencyContact">Kontak Darurat</Label>
                      <Input
                        id="new-patient-emergencyContact"
                        value={newPatientForm.emergencyContact}
                        onChange={(event) => setNewPatientForm((prev) => ({
                            ...prev,
                            emergencyContact: event.target.value,
                          }))}
                      />
                    </div>
                    <div className="sm:col-span-3 space-y-1">
                      <Label htmlFor="new-patient-emergencyPhone">No. Telepon Darurat</Label>
                      <Input
                        id="new-patient-emergencyPhone"
                        value={newPatientForm.emergencyPhone}
                        onChange={(event) => setNewPatientForm((prev) => ({
                            ...prev,
                            emergencyPhone: event.target.value,
                          }))}
                      />
                    </div>
                    <div className="sm:col-span-6 space-y-1">
                      <Label htmlFor="new-patient-address">Alamat *</Label>
                      <Textarea
                        id="new-patient-address"
                        value={newPatientForm.address}
                        onChange={(event) =>
                          setNewPatientForm((prev) => ({ ...prev, address: event.target.value }))
                        }
                        required
                      />
                    </div>
                  </div>
                )}
              </div>

              <div className="space-y-2">
                <Label>Dokter *</Label>
                <Select
                  value={formData.doctorId}
                  onValueChange={(value) =>
                    setFormData({ ...formData, doctorId: value })
                  }
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Pilih dokter" />
                  </SelectTrigger>
                  <SelectContent>
                    {doctors
                      .filter((d) => d.status === "Aktif")
                      .map((doctor) => (
                        <SelectItem key={doctor.id} value={doctor.id}>
                          {doctor.name} - {doctor.specialization}
                        </SelectItem>
                      ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label>Layanan *</Label>
                <Popover>
                  <PopoverTrigger asChild>
                    <button
                      type="button"
                      className="flex w-full items-center justify-between gap-3 rounded-[1rem] border border-border/60 bg-surface/80 px-4 py-3 text-left text-sm font-semibold text-foreground shadow-[inset_3px_3px_10px_rgba(15,23,42,0.06)] transition hover:border-primary/80"
                    >
                      <div className="flex flex-col">
                        <span className="text-sm font-semibold text-foreground">
                          {selectedServiceNames.length > 0
                            ? selectedServiceNames.join(", ")
                            : "Pilih satu atau lebih layanan"}
                        </span>
                        <span className="text-xs text-muted-foreground">
                          {selectedServiceNames.length > 0
                            ? `${selectedServiceNames.length} layanan dipilih`
                            : "Pilihan akan tercatat di kunjungan"}
                        </span>
                      </div>
                      <ChevronDown className="h-4 w-4 text-muted-foreground" />
                    </button>
                  </PopoverTrigger>
                  <PopoverContent
                    align="start"
                    sideOffset={8}
                    className="w-full max-w-md space-y-3 rounded-3xl border border-border/40 bg-background p-4 shadow-[0_25px_55px_rgba(15,23,42,0.2)]"
                  >
                    <div className="flex flex-col gap-3 max-h-72 overflow-y-auto pr-1">
                      {services.filter((service) => service.status === "Aktif").length === 0 ? (
                        <p className="text-xs text-muted-foreground">
                          Tidak ada layanan aktif saat ini.
                        </p>
                      ) : (
                        services
                          .filter((service) => service.status === "Aktif")
                          .map((service) => (
                            <label
                              key={service.id}
                              className="flex cursor-pointer items-center gap-3 rounded-2xl border border-border/30 bg-background/60 px-3 py-2 transition hover:border-primary/70"
                            >
                              <Checkbox
                                checked={formData.serviceIds.includes(service.id)}
                                onCheckedChange={(checked) =>
                                  toggleServiceSelection(service.id, checked === true)
                                }
                              />
                              <div className="flex-1">
                                <p className="text-sm font-semibold text-foreground">
                                  {service.name}
                                </p>
                                <p className="text-xs text-muted-foreground">
                                  {service.category} • Rp{" "}
                                  {service.price.toLocaleString("id-ID")}
                                </p>
                              </div>
                            </label>
                          ))
                      )}
                    </div>
                  </PopoverContent>
                </Popover>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Tanggal *</Label>
                  <Input
                    type="date"
                    value={formData.date}
                    onChange={(e) =>
                      setFormData({ ...formData, date: e.target.value })
                    }
                    min={getLocalDateKey()}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label>Jam *</Label>
                  <Input
                    type="time"
                    value={formData.time}
                    onChange={(e) =>
                      setFormData({ ...formData, time: e.target.value })
                    }
                    required
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label>Catatan</Label>
                <Textarea
                  value={formData.notes}
                  onChange={(e) =>
                    setFormData({ ...formData, notes: e.target.value })
                  }
                  placeholder="Catatan tambahan (opsional)"
                />
              </div>

              <DialogFooter className="flex justify-end gap-2 pt-3">
                <Button type="button" variant="outline" onClick={resetForm}>
                  Batal
                </Button>
                <Button
                  type="submit"
                  disabled={isSubmitDisabled}
                >
                  {isCreatingPatient ? "Menyimpan..." : "Daftarkan"}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Date Selector and Stats */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
        <Card className="lg:col-span-1">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <CalendarDays className="w-4 h-4" />
              Pilih Tanggal
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
            />
            <p className="text-xs text-muted-foreground mt-2">
              {formatDate(selectedDate)}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Menunggu
            </CardTitle>
            <Timer className="w-4 h-4 text-chart-4" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{waitingCount}</div>
            <p className="text-xs text-muted-foreground">pasien</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Sedang Diperiksa
            </CardTitle>
            <Stethoscope className="w-4 h-4 text-primary" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{inProgressCount}</div>
            <p className="text-xs text-muted-foreground">pasien</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Selesai
            </CardTitle>
            <CheckCircle2 className="w-4 h-4 text-chart-2" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{completedCount}</div>
            <p className="text-xs text-muted-foreground">pasien</p>
          </CardContent>
        </Card>
      </div>

      {/* Queue Table */}
      <Card>
        <CardHeader>
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div>
              <CardTitle className="text-base">Daftar Antrian</CardTitle>
              <CardDescription>
                Antrian kunjungan untuk tanggal {formatDate(selectedDate)}
              </CardDescription>
            </div>
            <div className="relative w-full md:w-80">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={queueSearchTerm}
                onChange={(event) => setQueueSearchTerm(event.target.value)}
                placeholder="Cari pasien, dokter, layanan, no. antrian"
                className="pl-9"
              />
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="all">
            <TabsList className="mb-4">
              <TabsTrigger value="all">
                Semua ({filteredAppointments.length})
              </TabsTrigger>
              <TabsTrigger value="waiting">
                Menunggu ({waitingAppointments.length})
              </TabsTrigger>
              <TabsTrigger value="progress">
                Proses ({progressAppointments.length})
              </TabsTrigger>
              <TabsTrigger value="done">
                Selesai ({completedAppointments.length})
              </TabsTrigger>
            </TabsList>

            <TabsContent value="all">
              <QueueTable
                appointments={filteredAppointments}
                onUpdateStatus={updateStatus}
                getNextStatus={getNextStatus}
                onOpenTriage={openTriageDialog}
                onEdit={openEditDialog}
                onStartExamination={handleStartExamination}
                onContinueExamination={handleContinueExamination}
                onDelete={handleDeleteAppointment}
              />
            </TabsContent>
            <TabsContent value="waiting">
              <QueueTable
                appointments={waitingAppointments}
                onUpdateStatus={updateStatus}
                getNextStatus={getNextStatus}
                onOpenTriage={openTriageDialog}
                onEdit={openEditDialog}
                onStartExamination={handleStartExamination}
                onContinueExamination={handleContinueExamination}
                onDelete={handleDeleteAppointment}
              />
            </TabsContent>
            <TabsContent value="progress">
              <QueueTable
                appointments={progressAppointments}
                onUpdateStatus={updateStatus}
                getNextStatus={getNextStatus}
                onOpenTriage={openTriageDialog}
                onEdit={openEditDialog}
                onStartExamination={handleStartExamination}
                onContinueExamination={handleContinueExamination}
                onDelete={handleDeleteAppointment}
              />
            </TabsContent>
            <TabsContent value="done">
              <QueueTable
                appointments={completedAppointments}
                onUpdateStatus={updateStatus}
                getNextStatus={getNextStatus}
                onOpenTriage={openTriageDialog}
                onEdit={openEditDialog}
                onStartExamination={handleStartExamination}
                onContinueExamination={handleContinueExamination}
                onDelete={handleDeleteAppointment}
              />
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>

      <Dialog open={Boolean(triageAppointment)} onOpenChange={(open) => {
        if (!open) closeTriageDialog()
      }}>
        <DialogContent className="w-full max-w-3xl">
          <DialogHeader>
            <DialogTitle>Triase Perawat</DialogTitle>
            <DialogDescription>
              Catat keluhan awal dan tanda vital agar dokter dapat melanjutkan pemeriksaan dari data yang sama.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleTriageSubmit} className="space-y-5">
            {triageAppointment && (
              <div className="rounded-lg border border-border/60 p-3 text-sm">
                <p className="font-medium">{triageAppointment.patientName}</p>
                <p className="text-muted-foreground">Dokter: {triageAppointment.doctorName} | No. antrian {triageAppointment.queueNumber}</p>
              </div>
            )}
            <div className="space-y-2">
              <Label>Keluhan Awal</Label>
              <Textarea
                value={triageForm.complaints}
                onChange={(event) => setTriageForm({ ...triageForm, complaints: event.target.value })}
                placeholder="Keluhan yang disampaikan pasien sebelum pemeriksaan"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label>Tekanan Darah</Label>
                <Input value={triageForm.bloodPressure} onChange={(event) => setTriageForm({ ...triageForm, bloodPressure: event.target.value })} placeholder="120/80 mmHg" />
              </div>
              <div className="space-y-2">
                <Label>Detak Jantung</Label>
                <Input value={triageForm.heartRate} onChange={(event) => setTriageForm({ ...triageForm, heartRate: event.target.value })} placeholder="72 bpm" />
              </div>
              <div className="space-y-2">
                <Label>Suhu Tubuh</Label>
                <Input value={triageForm.temperature} onChange={(event) => setTriageForm({ ...triageForm, temperature: event.target.value })} placeholder="36.5 C" />
              </div>
              <div className="space-y-2">
                <Label>Berat Badan</Label>
                <Input value={triageForm.weight} onChange={(event) => setTriageForm({ ...triageForm, weight: event.target.value })} placeholder="70 kg" />
              </div>
              <div className="space-y-2">
                <Label>Tinggi Badan</Label>
                <Input value={triageForm.height} onChange={(event) => setTriageForm({ ...triageForm, height: event.target.value })} placeholder="170 cm" />
              </div>
              <div className="space-y-2">
                <Label>Laju Pernapasan</Label>
                <Input value={triageForm.respiratoryRate} onChange={(event) => setTriageForm({ ...triageForm, respiratoryRate: event.target.value })} placeholder="16/menit" />
              </div>
            </div>
            <div className="space-y-2">
              <Label>Catatan Perawat</Label>
              <Textarea
                value={triageForm.notes}
                onChange={(event) => setTriageForm({ ...triageForm, notes: event.target.value })}
                placeholder="Catatan observasi awal, alergi yang disampaikan, atau instruksi prioritas"
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={closeTriageDialog}>Batal</Button>
              <Button type="submit">Simpan Triase</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

    </div>
  )
}

function QueueTable({
  appointments,
  onUpdateStatus,
  getNextStatus,
  onOpenTriage,
  onEdit,
  onStartExamination,
  onContinueExamination,
  onDelete,
}: {
  appointments: Appointment[]
  onUpdateStatus: (id: string, status: Appointment["status"]) => void
  getNextStatus: (current: Appointment["status"]) => Appointment["status"] | null
  onOpenTriage: (appointment: Appointment) => void
  onEdit: (appointment: Appointment) => void
  onStartExamination: (appointmentId: string) => void
  onContinueExamination: (appointmentId: string) => void
  onDelete: (id: string) => void
}) {
  return (
    <div className="rounded-md border overflow-x-auto">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="w-16">No.</TableHead>
            <TableHead>Pasien</TableHead>
            <TableHead className="hidden md:table-cell">Dokter</TableHead>
            <TableHead className="hidden lg:table-cell">Layanan</TableHead>
            <TableHead className="hidden md:table-cell">Jam</TableHead>
            <TableHead>Triase</TableHead>
            <TableHead>Status</TableHead>
            <TableHead className="text-right">Aksi</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {appointments.length === 0 ? (
            <TableRow>
              <TableCell colSpan={8} className="text-center py-8 text-muted-foreground">
                Tidak ada data antrian
              </TableCell>
            </TableRow>
          ) : (
            appointments.map((appt) => (
              <TableRow key={appt.id}>
                <TableCell>
                  <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center font-bold text-primary">
                    {appt.queueNumber}
                  </div>
                </TableCell>
                <TableCell>
                  <div>
                    <p className="font-medium">{appt.patientName}</p>
                    <p className="text-xs text-muted-foreground md:hidden">
                      {appt.doctorName}
                    </p>
                  </div>
                </TableCell>
                <TableCell className="hidden md:table-cell">{appt.doctorName}</TableCell>
                <TableCell className="hidden lg:table-cell">
                  {appt.serviceNames?.length
                    ? appt.serviceNames.join(", ")
                    : appt.serviceName}
                </TableCell>
                <TableCell className="hidden md:table-cell">
                  <div className="flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    {appt.time}
                  </div>
                </TableCell>
                <TableCell>
                  <Button
                    size="sm"
                    variant={appt.triage ? "secondary" : "outline"}
                    onClick={() => onOpenTriage(appt)}
                  >
                    <ClipboardPlus className="w-3 h-3 mr-1" />
                    {appt.triage ? "Tercatat" : "Isi"}
                  </Button>
                </TableCell>
                <TableCell>
                  <Badge className={statusColors[appt.status]}>{appt.status}</Badge>
                </TableCell>
                <TableCell className="text-right">
                  <div className="flex flex-wrap justify-end gap-2">
                    {appt.status === "Dipanggil" && (
                      <Button
                        size="sm"
                        variant="default"
                        onClick={() => onStartExamination(appt.id)}
                        className="bg-primary hover:bg-primary/90"
                      >
                        <UserCheck className="w-3 h-3 mr-1" />
                        Mulai Periksa
                      </Button>
                    )}

                    {appt.status === "Diperiksa" && (
                      <Button
                        size="sm"
                        variant="default"
                        onClick={() => onContinueExamination(appt.id)}
                      >
                        <Stethoscope className="w-3 h-3 mr-1" />
                        Lanjut Periksa
                      </Button>
                    )}

                    {appt.status !== "Dipanggil" && getNextStatus(appt.status) && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          const next = getNextStatus(appt.status)
                          if (next) onUpdateStatus(appt.id, next)
                        }}
                      >
                        {appt.status === "Menunggu" && (
                          <>
                            <Play className="w-3 h-3 mr-1" />
                            Panggil
                          </>
                        )}
                      </Button>
                    )}
                    {appt.status === "Menunggu" && (
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => onUpdateStatus(appt.id, "Batal")}
                      >
                        <XCircle className="w-3 h-3" />
                      </Button>
                    )}
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => onEdit(appt)}
                      className="gap-1"
                    >
                      <Edit className="w-3 h-3" />
                      <span className="text-xs">Edit</span>
                    </Button>
                    <Button
                      size="sm"
                      variant="destructive"
                      onClick={() => onDelete(appt.id)}
                      className="gap-1"
                    >
                      <Trash2 className="w-3 h-3" />
                      <span className="text-xs">Hapus</span>
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
    </div>
  )
}
