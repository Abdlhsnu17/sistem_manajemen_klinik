"use client"

import React from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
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
import { Textarea } from "@/components/ui/textarea";
import { DataError, DataLoading, useClinicData } from "@/hooks/use-clinic-data";
import { useToast } from "@/hooks/use-toast";
import type { Appointment, MedicalRecord, Patient } from "@/lib/auth-types";
import { getCurrentUser } from "@/lib/auth-utils";
import {
    calculateAge,
    createPatient,
    deletePatient,
    formatDate,
    generateNoRM,
    getPatientAppointments,
    getPatientMedicalRecords,
    updatePatient,
} from "@/lib/clinic-utils";
import {
    CalendarClock,
    CalendarPlus,
    AlertTriangle,
    Edit,
    Eye,
    FileText,
    Plus,
    Search,
    Stethoscope,
    Trash2,
    UserPlus,
    Users
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

export default function PasienPage() {
  const router = useRouter()
  const { toast } = useToast()
  const { data: patients, loading, error, refetch } = useClinicData<Patient>("patients")
  const [searchTerm, setSearchTerm] = useState("")
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [isViewDialogOpen, setIsViewDialogOpen] = useState(false)
  const [editingPatient, setEditingPatient] = useState<Patient | null>(null)
  const [viewingPatient, setViewingPatient] = useState<Patient | null>(null)
  const [deletingPatient, setDeletingPatient] = useState<Patient | null>(null);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [patientRecords, setPatientRecords] = useState<MedicalRecord[]>([])
  const [patientAppointments, setPatientAppointments] = useState<Appointment[]>([])
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [formData, setFormData] = useState<Partial<Patient>>({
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

  useEffect(() => {
    const user = getCurrentUser()
    if (!user) {
      router.push("/login")
    }
  }, [router])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSubmitting(true)

    try {
      if (editingPatient) {
        await updatePatient(editingPatient.id, formData)
      } else {
        const noRM = await generateNoRM()
        await createPatient({
          ...formData,
          noRM,
          name: formData.name || "",
          nik: formData.nik || "",
          birthDate: formData.birthDate || "",
          gender: (formData.gender as "Laki-laki" | "Perempuan") || "Laki-laki",
          address: formData.address || "",
          phone: formData.phone || "",
        })
      }

      await refetch()
      resetForm()
    } catch (error) {
      console.error("Error saving patient:", error)
      toast({
        title: "Gagal Menyimpan Pasien",
        description: "Data pasien belum dapat disimpan. Periksa kembali isian lalu coba lagi.",
        variant: "destructive",
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  const resetForm = () => {
    setFormData({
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
    setEditingPatient(null)
    setIsDialogOpen(false)
  }

  const handleEdit = (patient: Patient) => {
    setEditingPatient(patient)
    setFormData(patient)
    setIsDialogOpen(true)
  }

  const handleView = async (patient: Patient) => {
    setViewingPatient(patient)
    const [records, appointments] = await Promise.all([
      getPatientMedicalRecords(patient.id),
      getPatientAppointments(patient.id),
    ])
    setPatientRecords(records)
    setPatientAppointments(appointments)
    setIsViewDialogOpen(true)
  }

  const handleCreateAppointment = (patient: Patient) => {
    router.push(`/antrian?patientId=${encodeURIComponent(patient.id)}`)
  }

  const openDeleteDialog = (patient: Patient) => {
    setDeletingPatient(patient);
    setIsDeleteDialogOpen(true);
  };

  const handleDelete = async () => {
    if (!deletingPatient) return;
    try {
      await deletePatient(deletingPatient.id);
      await refetch();
      toast({
        title: "Pasien Dihapus",
        description: `Pasien ${deletingPatient.name} berhasil dihapus.`,
      });
    } catch (error) {
      console.error("Error deleting patient:", error);
      toast({
        title: "Gagal Menghapus Pasien",
        description: "Data pasien belum dapat dihapus. Muat ulang data lalu coba lagi.",
        variant: "destructive",
      });
    } finally {
      setIsDeleteDialogOpen(false);
      setDeletingPatient(null);
    }
  }

  if (loading) return <DataLoading />
  if (error) return <DataError error={error} onRetry={refetch} />

  const filteredPatients = patients.filter(
    (p) =>
      p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.noRM.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.nik.includes(searchTerm) ||
      p.phone.includes(searchTerm)
  )

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:justify-between md:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Data Pasien</h1>
          <p className="text-muted-foreground text-sm">
            Kelola data pasien klinik
          </p>
        </div>
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button onClick={() => resetForm()}>
              <Plus className="w-4 h-4 mr-2" />
              Tambah Pasien
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>
                {editingPatient ? "Edit Pasien" : "Tambah Pasien Baru"}
              </DialogTitle>
              <DialogDescription>
                {editingPatient
                  ? "Perbarui informasi pasien"
                  : "Isi formulir untuk mendaftarkan pasien baru"}
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="name">Nama Lengkap *</Label>
                  <Input
                    id="name"
                    value={formData.name}
                    onChange={(e) =>
                      setFormData({ ...formData, name: e.target.value })
                    }
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="nik">NIK *</Label>
                  <Input
                    id="nik"
                    value={formData.nik}
                    onChange={(e) =>
                      setFormData({ ...formData, nik: e.target.value })
                    }
                    maxLength={16}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="birthDate">Tanggal Lahir *</Label>
                  <Input
                    id="birthDate"
                    type="date"
                    value={formData.birthDate}
                    onChange={(e) =>
                      setFormData({ ...formData, birthDate: e.target.value })
                    }
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="gender">Jenis Kelamin *</Label>
                  <Select
                    value={formData.gender}
                    onValueChange={(value) =>
                      setFormData({ ...formData, gender: value as "Laki-laki" | "Perempuan" })
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Laki-laki">Laki-laki</SelectItem>
                      <SelectItem value="Perempuan">Perempuan</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="phone">No. Telepon *</Label>
                  <Input
                    id="phone"
                    value={formData.phone}
                    onChange={(e) =>
                      setFormData({ ...formData, phone: e.target.value })
                    }
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="email">Email</Label>
                  <Input
                    id="email"
                    type="email"
                    value={formData.email}
                    onChange={(e) =>
                      setFormData({ ...formData, email: e.target.value })
                    }
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="bloodType">Golongan Darah</Label>
                  <Select
                    value={formData.bloodType || ""}
                    onValueChange={(value) =>
                      setFormData({ ...formData, bloodType: value as Patient["bloodType"] })
                    }
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Pilih golongan darah" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="A">A</SelectItem>
                      <SelectItem value="B">B</SelectItem>
                      <SelectItem value="AB">AB</SelectItem>
                      <SelectItem value="O">O</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="allergies">Alergi</Label>
                  <Input
                    id="allergies"
                    value={formData.allergies}
                    onChange={(e) =>
                      setFormData({ ...formData, allergies: e.target.value })
                    }
                    placeholder="Contoh: Penisilin, Kacang"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="address">Alamat *</Label>
                <Textarea
                  id="address"
                  value={formData.address}
                  onChange={(e) =>
                    setFormData({ ...formData, address: e.target.value })
                  }
                  required
                />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="emergencyContact">Kontak Darurat</Label>
                  <Input
                    id="emergencyContact"
                    value={formData.emergencyContact}
                    onChange={(e) =>
                      setFormData({ ...formData, emergencyContact: e.target.value })
                    }
                    placeholder="Nama kontak darurat"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="emergencyPhone">No. Telepon Darurat</Label>
                  <Input
                    id="emergencyPhone"
                    value={formData.emergencyPhone}
                    onChange={(e) =>
                      setFormData({ ...formData, emergencyPhone: e.target.value })
                    }
                  />
                </div>
              </div>
              <DialogFooter>
                <Button type="submit" disabled={isSubmitting}>
                  {isSubmitting 
                    ? "Menyimpan..."
                    : editingPatient 
                    ? "Simpan Perubahan" 
                    : "Daftarkan Pasien"}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
        <Dialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2"><AlertTriangle className="h-5 w-5 text-destructive" />Hapus Pasien</DialogTitle>
              <DialogDescription>
                Apakah Anda yakin ingin menghapus data pasien <strong>{deletingPatient?.name}</strong>? Tindakan ini akan menghapus semua data terkait dan tidak dapat dibatalkan.
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsDeleteDialogOpen(false)}>Batal</Button>
              <Button variant="destructive" onClick={handleDelete}>Ya, Hapus</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Total Pasien
            </CardTitle>
            <Users className="w-4 h-4 text-primary" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{patients.length}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Pasien Laki-laki
            </CardTitle>
            <UserPlus className="w-4 h-4 text-chart-1" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {patients.filter((p) => p.gender === "Laki-laki").length}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Pasien Perempuan
            </CardTitle>
            <UserPlus className="w-4 h-4 text-chart-5" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {patients.filter((p) => p.gender === "Perempuan").length}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Search and Table */}
      <Card>
        <CardHeader>
          <div className="flex flex-col md:flex-row md:items-center gap-4">
            <div className="flex-1">
              <CardTitle className="text-base">Daftar Pasien</CardTitle>
              <CardDescription>
                Cari berdasarkan nama, No. RM, NIK, atau telepon
              </CardDescription>
            </div>
            <div className="relative w-full md:w-72">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Cari pasien..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-9"
              />
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="rounded-md border overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>No. RM</TableHead>
                  <TableHead>Nama</TableHead>
                  <TableHead className="hidden md:table-cell">Jenis Kelamin</TableHead>
                  <TableHead className="hidden md:table-cell">Usia</TableHead>
                  <TableHead className="hidden lg:table-cell">Telepon</TableHead>
                  <TableHead className="text-right">Aksi</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredPatients.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                      {searchTerm
                        ? "Tidak ada pasien yang sesuai dengan pencarian"
                        : "Belum ada data pasien"}
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredPatients.map((patient) => (
                    <TableRow key={patient.id}>
                      <TableCell className="font-mono text-sm">
                        {patient.noRM}
                      </TableCell>
                      <TableCell className="font-medium">{patient.name}</TableCell>
                      <TableCell className="hidden md:table-cell">
                        <Badge variant={patient.gender === "Laki-laki" ? "default" : "secondary"}>
                          {patient.gender}
                        </Badge>
                      </TableCell>
                      <TableCell className="hidden md:table-cell">
                        {calculateAge(patient.birthDate)} tahun
                      </TableCell>
                      <TableCell className="hidden lg:table-cell">{patient.phone}</TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => router.push(`/antrian?action=daftar&patientId=${patient.id}`)}
                          >
                            <Stethoscope className="w-4 h-4 mr-2" />
                            Daftarkan Kunjungan
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleView(patient)}
                          >
                            <Eye className="w-4 h-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleEdit(patient)}
                          >
                            <Edit className="w-4 h-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => openDeleteDialog(patient)}
                          >
                            <Trash2 className="w-4 h-4 text-destructive" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {/* View Patient Dialog */}
      <Dialog open={isViewDialogOpen} onOpenChange={setIsViewDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Detail Pasien</DialogTitle>
            <DialogDescription>Informasi lengkap pasien</DialogDescription>
          </DialogHeader>
          {viewingPatient && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-muted-foreground">No. Rekam Medis</p>
                  <p className="font-mono font-medium">{viewingPatient.noRM}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">NIK</p>
                  <p className="font-medium">{viewingPatient.nik}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Nama Lengkap</p>
                  <p className="font-medium">{viewingPatient.name}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Jenis Kelamin</p>
                  <p className="font-medium">{viewingPatient.gender}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Tanggal Lahir</p>
                  <p className="font-medium">
                    {formatDate(viewingPatient.birthDate)} ({calculateAge(viewingPatient.birthDate)} tahun)
                  </p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Golongan Darah</p>
                  <p className="font-medium">{viewingPatient.bloodType || "-"}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Telepon</p>
                  <p className="font-medium">{viewingPatient.phone}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Email</p>
                  <p className="font-medium">{viewingPatient.email || "-"}</p>
                </div>
                <div className="col-span-2">
                  <p className="text-sm text-muted-foreground">Alamat</p>
                  <p className="font-medium">{viewingPatient.address}</p>
                </div>
                <div className="col-span-2">
                  <p className="text-sm text-muted-foreground">Alergi</p>
                  <p className="font-medium">{viewingPatient.allergies || "-"}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Kontak Darurat</p>
                  <p className="font-medium">{viewingPatient.emergencyContact || "-"}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Telepon Darurat</p>
                  <p className="font-medium">{viewingPatient.emergencyPhone || "-"}</p>
                </div>
              </div>

              {patientRecords.length > 0 && (
                <div className="border-t pt-4">
                  <h4 className="font-medium mb-3 flex items-center gap-2">
                    <FileText className="w-4 h-4" />
                    Riwayat Kunjungan ({patientRecords.length})
                  </h4>
                  <div className="space-y-2">
                    {patientRecords.slice(0, 5).map((record) => (
                      <div
                        key={record.id}
                        className="rounded-lg border border-border/60 bg-transparent p-3"
                      >
                        <div className="flex justify-between items-start">
                          <div>
                            <p className="font-medium text-sm">{record.diagnosis}</p>
                            <p className="text-xs text-muted-foreground">
                              {formatDate(record.date)} - {record.doctorName}
                            </p>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="border-t pt-4">
                <div className="mb-3 flex items-center justify-between gap-3">
                  <h4 className="font-medium flex items-center gap-2">
                    <CalendarClock className="w-4 h-4" />
                    Pendaftaran & Antrian ({patientAppointments.length})
                  </h4>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => handleCreateAppointment(viewingPatient)}
                  >
                    <CalendarPlus className="w-4 h-4" />
                    Daftar Kunjungan
                  </Button>
                </div>
                {patientAppointments.length === 0 ? (
                  <p className="text-sm text-muted-foreground">
                    Belum ada jadwal atau antrian untuk pasien ini.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {patientAppointments.slice(0, 5).map((appointment) => (
                      <div
                        key={appointment.id}
                        className="rounded-lg border border-border/60 bg-transparent p-3"
                      >
                        <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                          <div>
                            <p className="font-medium text-sm">
                              {appointment.serviceNames?.length
                                ? appointment.serviceNames.join(", ")
                                : appointment.serviceName}
                            </p>
                            <p className="text-xs text-muted-foreground">
                              {formatDate(appointment.date)} {appointment.time} - {appointment.doctorName}
                            </p>
                          </div>
                          <div className="flex items-center gap-2">
                            <Badge variant="outline">No. {appointment.queueNumber}</Badge>
                            <Badge>{appointment.status}</Badge>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
